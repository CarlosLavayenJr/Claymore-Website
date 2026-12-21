using Npgsql;

internal sealed record ClubMember(string Subject, string Email, string? Name);

internal sealed class ClubMemberDirectory(NpgsqlDataSource dataSource, IConfiguration configuration)
{
    /// <param name="keepExistingName">
    /// Keep the stored name when <paramref name="member"/> has none (Apple sends the name only once).
    /// </param>
    /// <returns>The member's stored display name after the update.</returns>
    public async Task<string?> ObserveSignInAsync(ClubMember member, CancellationToken ct, bool keepExistingName = false)
    {
        await using var command = dataSource.CreateCommand("""
            INSERT INTO club_members (google_subject, email, display_name)
            VALUES (@subject, @email, @name)
            ON CONFLICT (google_subject) DO UPDATE SET
                email = EXCLUDED.email,
                display_name = CASE
                    WHEN club_members.name_set_by IS NOT NULL THEN club_members.display_name
                    WHEN @keepName THEN COALESCE(EXCLUDED.display_name, club_members.display_name)
                    ELSE EXCLUDED.display_name END,
                last_sign_in_at = now()
            RETURNING display_name
            """);
        command.Parameters.AddWithValue("subject", member.Subject);
        command.Parameters.AddWithValue("email", member.Email.Trim());
        command.Parameters.Add("name", NpgsqlTypes.NpgsqlDbType.Text).Value =
            (object?)member.Name ?? DBNull.Value;
        command.Parameters.AddWithValue("keepName", keepExistingName);
        return await command.ExecuteScalarAsync(ct) as string;
    }

    internal const int MaxNameLength = 80;

    public async Task<string?> NameAsync(string subject, CancellationToken ct)
    {
        await using var command = dataSource.CreateCommand("SELECT display_name FROM club_members WHERE google_subject = @subject");
        command.Parameters.AddWithValue("subject", subject);
        return await command.ExecuteScalarAsync(ct) as string;
    }

    /// <summary>Trims and collapses spaces; null when empty or longer than 80 characters.</summary>
    internal static string? CleanName(string? name)
    {
        var clean = string.Join(' ', (name ?? "").Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
        return clean.Length is >= 1 and <= MaxNameLength ? clean : null;
    }

    /// <summary>
    /// Sets a member's name (they typed it, or an admin did). Sign-in won't replace it afterwards,
    /// and their app sessions pick it up on the next token refresh.
    /// </summary>
    /// <returns>False when there's no such member.</returns>
    public async Task<bool> SetNameAsync(string subject, string name, string setBy, CancellationToken ct)
    {
        await using var connection = await dataSource.OpenConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        await using (var update = new NpgsqlCommand("""
            UPDATE club_members SET display_name = @name, name_set_by = @by, name_set_at = now()
            WHERE google_subject = @subject
            """, connection, transaction))
        {
            update.Parameters.AddWithValue("subject", subject);
            update.Parameters.AddWithValue("name", name);
            update.Parameters.AddWithValue("by", setBy);
            if (await update.ExecuteNonQueryAsync(ct) == 0) return false;
        }
        await using (var sessions = new NpgsqlCommand(
            "UPDATE mobile_refresh_tokens SET display_name = @name WHERE google_subject = @subject", connection, transaction))
        {
            sessions.Parameters.AddWithValue("subject", subject);
            sessions.Parameters.AddWithValue("name", name);
            await sessions.ExecuteNonQueryAsync(ct);
        }
        await transaction.CommitAsync(ct);
        return true;
    }

    /// <summary>
    /// The member a Google or Apple sign-in belongs to (one member per person, see migration 016):
    /// the member this provider account is linked to; else the member with the same verified email,
    /// so signing in with Apple after Google (same address) is the same member; else a new member
    /// whose subject is this account's. Reads only: after the role check, call
    /// <see cref="RememberIdentityAsync"/>. The returned email is the member's, which is the one
    /// invitations match, so a linked Apple relay address still gets the member's role.
    /// </summary>
    /// <param name="signIn">The provider account: its subject (Google's, or <c>apple|</c> + Apple's),
    /// verified email and the name it sent, if any.</param>
    public async Task<ClubMember> ResolveAsync(ClubMember signIn, CancellationToken ct)
    {
        await using (var linked = dataSource.CreateCommand("""
            SELECT m.google_subject, m.email, m.display_name
            FROM member_identities i JOIN club_members m ON m.google_subject = i.member_subject
            WHERE i.provider_subject = @provider
            """))
        {
            linked.Parameters.AddWithValue("provider", signIn.Subject);
            await using var reader = await linked.ExecuteReaderAsync(ct);
            if (await reader.ReadAsync(ct))
                return new ClubMember(reader.GetString(0), reader.GetString(1),
                    signIn.Name ?? (reader.IsDBNull(2) ? null : reader.GetString(2)));
        }

        await using var sameEmail = dataSource.CreateCommand("""
            SELECT google_subject, email, display_name FROM club_members
            WHERE lower(btrim(email)) = lower(btrim(@email))
            ORDER BY first_sign_in_at, google_subject LIMIT 1
            """);
        sameEmail.Parameters.AddWithValue("email", signIn.Email);
        await using (var reader = await sameEmail.ExecuteReaderAsync(ct))
        {
            if (await reader.ReadAsync(ct))
                return new ClubMember(reader.GetString(0), reader.GetString(1),
                    signIn.Name ?? (reader.IsDBNull(2) ? null : reader.GetString(2)));
        }
        return signIn;
    }

    /// <summary>Records that <paramref name="providerSubject"/> signs in as <paramref name="memberSubject"/>.</summary>
    public async Task RememberIdentityAsync(string providerSubject, string memberSubject, CancellationToken ct)
    {
        await using var command = dataSource.CreateCommand("""
            INSERT INTO member_identities (provider_subject, member_subject) VALUES (@provider, @member)
            ON CONFLICT (provider_subject) DO NOTHING
            """);
        command.Parameters.AddWithValue("provider", providerSubject);
        command.Parameters.AddWithValue("member", memberSubject);
        await command.ExecuteNonQueryAsync(ct);
    }

    /// <summary>
    /// Links an Apple account to <paramref name="memberSubject"/> (an explicit link from the app,
    /// needed for "Hide My Email" addresses). If that Apple account was already its own member
    /// (signed in on its own before linking) with no dues, that member is folded in: its row is
    /// removed and its app sessions end. False when the Apple account belongs to another member
    /// with dues, or to another person's account.
    /// </summary>
    public async Task<bool> LinkAsync(string providerSubject, string memberSubject, CancellationToken ct)
    {
        await using var connection = await dataSource.OpenConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        string? current;
        await using (var find = new NpgsqlCommand(
            "SELECT member_subject FROM member_identities WHERE provider_subject = @provider FOR UPDATE",
            connection, transaction))
        {
            find.Parameters.AddWithValue("provider", providerSubject);
            current = await find.ExecuteScalarAsync(ct) as string;
        }
        if (current == memberSubject) return true;
        if (current is not null)
        {
            // Only a standalone Apple member (its own subject) without dues can be folded in.
            await using var standalone = new NpgsqlCommand("""
                SELECT @current = @provider
                   AND NOT EXISTS (SELECT 1 FROM dues_assessments WHERE player_subject = @current)
                   AND NOT EXISTS (SELECT 1 FROM member_identities
                                   WHERE member_subject = @current AND provider_subject <> @provider)
                """, connection, transaction);
            standalone.Parameters.AddWithValue("current", current);
            standalone.Parameters.AddWithValue("provider", providerSubject);
            if (!(bool)(await standalone.ExecuteScalarAsync(ct))!) return false;

            await using var fold = new NpgsqlCommand("""
                UPDATE mobile_refresh_tokens SET revoked_at = now() WHERE google_subject = @current AND revoked_at IS NULL;
                DELETE FROM club_members WHERE google_subject = @current;
                UPDATE member_identities SET member_subject = @member, linked_at = now() WHERE provider_subject = @provider;
                """, connection, transaction);
            fold.Parameters.AddWithValue("current", current);
            fold.Parameters.AddWithValue("member", memberSubject);
            fold.Parameters.AddWithValue("provider", providerSubject);
            await fold.ExecuteNonQueryAsync(ct);
        }
        else
        {
            await using var insert = new NpgsqlCommand(
                "INSERT INTO member_identities (provider_subject, member_subject) VALUES (@provider, @member)",
                connection, transaction);
            insert.Parameters.AddWithValue("provider", providerSubject);
            insert.Parameters.AddWithValue("member", memberSubject);
            await insert.ExecuteNonQueryAsync(ct);
        }
        await transaction.CommitAsync(ct);
        return true;
    }

    /// <summary>Which providers can sign in as this member ("google", "apple").</summary>
    public async Task<string[]> ProvidersAsync(string memberSubject, CancellationToken ct)
    {
        await using var command = dataSource.CreateCommand("""
            SELECT provider_subject FROM member_identities WHERE member_subject = @member
            UNION SELECT @member
            """);
        command.Parameters.AddWithValue("member", memberSubject);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var providers = new SortedSet<string>(StringComparer.Ordinal);
        while (await reader.ReadAsync(ct))
            providers.Add(reader.GetString(0).StartsWith(AppleSignIn.SubjectPrefix, StringComparison.Ordinal)
                ? "apple" : "google");
        return [.. providers];
    }

    public async Task<List<ClubMember>> ListAsync(CancellationToken ct)
    {
        // Members who have signed in and are still invited, either through the
        // configured bootstrap lists or the club_invitations table.
        var invited = ClubRoles.ConfiguredEmails(configuration);
        var members = new List<ClubMember>();

        await using var command = dataSource.CreateCommand("""
            SELECT google_subject, email, display_name FROM club_members
            WHERE lower(email) = ANY(@invited)
               OR lower(email) IN (SELECT email FROM club_invitations)
            ORDER BY lower(COALESCE(display_name, email)), email, google_subject
            """);
        command.Parameters.AddWithValue("invited", invited);
        await using var reader = await command.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
            members.Add(new ClubMember(
                reader.GetString(0), reader.GetString(1),
                reader.IsDBNull(2) ? null : reader.GetString(2)));

        return members;
    }

    /// <summary>
    /// Each invited email's role as sign-in resolves it: the configured super admin wins, then the
    /// invitations table, then the configured player list.
    /// </summary>
    public async Task<Dictionary<string, string>> RolesAsync(CancellationToken ct)
    {
        var roles = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var email in ClubRoles.ConfiguredEmails(configuration, "PlayerEmails")) roles[email] = ClubRoles.Player;
        await using (var command = dataSource.CreateCommand("SELECT email, role FROM club_invitations"))
        await using (var reader = await command.ExecuteReaderAsync(ct))
            while (await reader.ReadAsync(ct))
                roles[reader.GetString(0)] = reader.GetString(1);
        foreach (var email in ClubRoles.ConfiguredEmails(configuration, "AdminEmails")) roles[email] = ClubRoles.SuperAdmin;
        return roles;
    }

    /// <summary>Every member in <see cref="ListAsync"/> with their role as sign-in resolves it.</summary>
    public async Task<List<(ClubMember Member, string Role)>> ListWithRolesAsync(CancellationToken ct)
    {
        var roles = await RolesAsync(ct);
        return (await ListAsync(ct))
            .Select(m => (Member: m, Role: roles.GetValueOrDefault(ClubInvitations.Normalize(m.Email), ClubRoles.Player)))
            .ToList();
    }

    /// <summary>
    /// Members who play: everyone in <see cref="ListAsync"/> except coaches (alumni included). They're
    /// the ones who can answer availability and be picked in lineups.
    /// </summary>
    public async Task<List<ClubMember>> ListPlayingAsync(CancellationToken ct) =>
        (await ListWithRolesAsync(ct)).Where(m => ClubRoles.Plays(m.Role) && !IsNonPlaying(m.Member))
            .Select(m => m.Member).ToList();

    /// <summary>Members who get club dues when they go to everyone: not coaches or alumni.</summary>
    public async Task<List<ClubMember>> ListDuesPayingAsync(CancellationToken ct) =>
        (await ListWithRolesAsync(ct)).Where(m => ClubRoles.PaysDues(m.Role) && !IsNonPlaying(m.Member))
            .Select(m => m.Member).ToList();

    /// <summary>A sign-in-only account like the App Store reviewer's: see <see cref="ClubRoles.IsNonPlaying"/>.</summary>
    public bool IsNonPlaying(ClubMember member) => ClubRoles.IsNonPlaying(configuration, member.Email);

    public async Task<ClubMember?> FindAsync(string subject, CancellationToken ct)
    {
        await using var command = dataSource.CreateCommand(
            "SELECT google_subject, email, display_name FROM club_members WHERE google_subject = @subject");
        command.Parameters.AddWithValue("subject", subject);
        await using var reader = await command.ExecuteReaderAsync(ct);
        return await reader.ReadAsync(ct)
            ? new ClubMember(reader.GetString(0), reader.GetString(1), reader.IsDBNull(2) ? null : reader.GetString(2))
            : null;
    }

    /// <summary>
    /// Takes a member out of the club: deletes their invitation (so sign-in no longer resolves a role),
    /// ends their app sessions, and drops their answers and lineup spots for matches from today on.
    /// Their member record, dues and payments are kept (the club's financial records), so inviting the
    /// same email again brings them back with their history.
    /// </summary>
    public async Task RemoveAsync(ClubMember member, CancellationToken ct)
    {
        var email = ClubInvitations.Normalize(member.Email);
        await using var connection = await dataSource.OpenConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        await using (var batch = new NpgsqlBatch(connection, transaction))
        {
            void Add(string sql)
            {
                var command = new NpgsqlBatchCommand(sql);
                command.Parameters.AddWithValue("subject", member.Subject);
                command.Parameters.AddWithValue("email", email);
                command.Parameters.AddWithValue("today", MatchAvailability.TodayInOrlando());
                batch.BatchCommands.Add(command);
            }
            Add("DELETE FROM club_invitations WHERE email = @email");
            Add("UPDATE mobile_refresh_tokens SET revoked_at = now() WHERE google_subject = @subject AND revoked_at IS NULL");
            Add("""
                DELETE FROM match_availability WHERE member_subject = @subject
                  AND fixture_id IN (SELECT sanity_id FROM fixtures WHERE fixture_date >= @today)
                """);
            Add("""
                DELETE FROM match_lineup_slots WHERE member_subject = @subject
                  AND fixture_id IN (SELECT sanity_id FROM fixtures WHERE fixture_date >= @today)
                """);
            await batch.ExecuteNonQueryAsync(ct);
        }
        await transaction.CommitAsync(ct);
    }
}

internal sealed record SetMemberName(string? Name);

internal static class MemberNameEndpoints
{
    public static void Map(WebApplication app)
    {
        app.MapPut("/v1/me/name", async (SetMemberName request, System.Security.Claims.ClaimsPrincipal user,
                ClubMemberDirectory members, CancellationToken ct) =>
            {
                if (ClubMemberDirectory.CleanName(request.Name) is not { } name)
                    return Results.BadRequest(new { error = "Enter your name, at most 80 characters." });
                var subject = user.FindFirst("sub")!.Value;
                return await members.SetNameAsync(subject, name, subject, ct)
                    ? Results.Ok(new { name }) : Results.NotFound();
            })
            .RequireAuthorization(GoogleSignIn.RolePolicy).AddEndpointFilter(SameOriginGuard.Filter)
            .WithTags("Members").WithSummary("Set my name as the club shows it (sign-in won't replace it)")
            .Produces(200).Produces(400).Produces(401).Produces(404);

        app.MapPut("/v1/admin/members/{subject}/name", async (string subject, SetMemberName request,
                System.Security.Claims.ClaimsPrincipal user, ClubMemberDirectory members, CancellationToken ct) =>
            {
                if (ClubMemberDirectory.CleanName(request.Name) is not { } name)
                    return Results.BadRequest(new { error = "Enter a name, at most 80 characters." });
                var admin = user.FindFirst("email")?.Value ?? user.FindFirst("sub")!.Value;
                return await members.SetNameAsync(subject, name, admin, ct) ? Results.Ok(new { subject, name }) : Results.NotFound();
            })
            .RequireAuthorization(GoogleSignIn.AdminPolicy).AddEndpointFilter(SameOriginGuard.Filter)
            .WithTags("Members").WithSummary("Set a member's name")
            .Produces(200).Produces(400).Produces(401).Produces(403).Produces(404);

        app.MapDelete("/v1/admin/members/{subject}", async (string subject, System.Security.Claims.ClaimsPrincipal user,
                ClubMemberDirectory members, ClubInvitations invitations, IConfiguration configuration,
                HttpContext context, CancellationToken ct) =>
            {
                context.Response.Headers.CacheControl = "no-store";
                if (await members.FindAsync(subject, ct) is not { } member) return Results.NotFound();
                var email = ClubInvitations.Normalize(member.Email);
                var roles = await members.RolesAsync(ct);
                if (!roles.TryGetValue(email, out var role)) return Results.NotFound(); // Already removed.

                if (string.Equals(user.FindFirst("sub")?.Value, subject, StringComparison.Ordinal) ||
                    string.Equals(ClubInvitations.Normalize(user.FindFirst("email")?.Value ?? ""), email, StringComparison.Ordinal))
                    return Results.Conflict(new { error = "You can't remove yourself." });
                if (role == ClubRoles.SuperAdmin)
                    return Results.Conflict(new { error = "That's the super admin, set in the API's settings." });
                if (ClubRoles.IsStaff(role) && !user.IsInRole(ClubRoles.SuperAdmin))
                    return Results.Json(new { error = "Only the super admin can remove admins and coaches." },
                        statusCode: StatusCodes.Status403Forbidden);
                if (ClubRoles.ConfiguredEmails(configuration, "PlayerEmails").Contains(email))
                    return Results.Conflict(new { error = "This member is in the API's settings (PlayerEmails). Remove them there." });

                await members.RemoveAsync(member, ct);
                invitations.Forget(email);
                return Results.NoContent();
            })
            .RequireAuthorization(GoogleSignIn.AdminPolicy).AddEndpointFilter(SameOriginGuard.Filter)
            .WithTags("Members").WithSummary("Remove a member from the club")
            .WithDescription("Deletes their invitation, ends their app sessions, and drops their availability and lineup " +
                "spots for matches from today on. Dues and payments are kept. Admins remove players and alumni; only the " +
                "super admin removes admins and coaches. 409 for yourself, the super admin, or an email in the API's settings.")
            .Produces(204).Produces(401).Produces(403).Produces(404).Produces(409);
    }
}
