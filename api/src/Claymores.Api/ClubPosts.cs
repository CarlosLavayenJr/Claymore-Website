using System.Security.Claims;
using Npgsql;

internal static class ClubPosts
{
    private sealed record PublishRequest(Guid Id, string? Title, string? Body, string? Alert, string? Audience = null);
    private sealed record Post(Guid Id, string Title, string Body, DateTime PublishedAt);

    public static void Map(WebApplication app)
    {
        var posts = app.MapGroup("/v1/club-posts").WithTags("Club posts");
        posts.MapGet("/", (NpgsqlDataSource db, HttpContext context, CancellationToken ct) =>
                ReadFeedAsync(db, context, ct))
            .RequireAuthorization(GoogleSignIn.RolePolicy);
        posts.MapGet("/players", (NpgsqlDataSource db, HttpContext context, CancellationToken ct) =>
                ClubRoles.Plays(ClubRoles.Of(context.User))
                    ? ReadFeedAsync(db, context, ct)
                    : Task.FromResult(Results.Forbid()))
            .RequireAuthorization(GoogleSignIn.RolePolicy);
        posts.MapGet("/{id:guid}", async (Guid id, NpgsqlDataSource db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            await using var command = db.CreateCommand(
                "SELECT id, title, body, published_at FROM club_posts WHERE id = @id");
            command.Parameters.AddWithValue("id", id);
            await using var reader = await command.ExecuteReaderAsync(ct);
            return await reader.ReadAsync(ct) ? Results.Ok(Read(reader)) : Results.NotFound();
        }).RequireAuthorization(GoogleSignIn.RolePolicy);
        // The targeted path prevents a new client from broadcasting through a server
        // that predates audience targeting and would ignore the audience field.
        foreach (var path in new[] { "/", "/targeted" })
            posts.MapPost(path, PublishAsync)
                .RequireAuthorization(GoogleSignIn.AdminPolicy)
                .AddEndpointFilter(SameOriginGuard.Filter);
    }

    private static async Task<IResult> ReadFeedAsync(NpgsqlDataSource db, HttpContext context, CancellationToken ct)
    {
        context.Response.Headers.CacheControl = "private, no-store";
        await using var command = db.CreateCommand("""
            SELECT id, title, body, published_at FROM club_posts
            ORDER BY published_at DESC, id DESC LIMIT 50
            """);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var result = new List<Post>();
        while (await reader.ReadAsync(ct)) result.Add(Read(reader));
        return Results.Ok(result);
    }

    private static Post Read(NpgsqlDataReader reader) =>
        new(reader.GetGuid(0), reader.GetString(1), reader.GetString(2), reader.GetDateTime(3));

    private static async Task<IResult> PublishAsync(PublishRequest request, ClaimsPrincipal user,
        NpgsqlDataSource db, IPushSender push, ClubMemberDirectory members, PushDevices devices,
        ILoggerFactory loggerFactory, CancellationToken ct)
    {
        if (!user.IsInRole(ClubRoles.SuperAdmin)) return Results.Forbid();
        var audience = request.Audience ?? "players";
        if (audience is not ("players" or "coaches" or "players_and_coaches" or "all"))
            return Results.BadRequest(new { error = "Choose a valid push audience." });
        if (request.Alert is null) audience = "players";
        var title = request.Title?.Trim();
        var body = request.Body?.Trim();
        if (request.Id == Guid.Empty || title is null or { Length: 0 or > 100 } ||
            body is null or { Length: 0 or > 500 } || request.Alert is not (null or "matches" or "practice"))
            return Results.BadRequest(new { error = "Enter a title (up to 100 characters) and a message (up to 500 characters)." });

        var topic = request.Alert switch
        {
            "matches" => MatchReminders.MatchesTopic,
            "practice" => EventReminders.EventsTopic,
            _ => null,
        };
        var status = topic is null ? "none" : "pending";
        await using var insert = db.CreateCommand("""
            INSERT INTO club_posts (id, title, body, author_subject, alert_topic, push_status, push_audience)
            VALUES (@id, @title, @body, @author, @topic, @status, @audience)
            ON CONFLICT (id) DO NOTHING
            """);
        var author = user.FindFirstValue("sub")!;
        insert.Parameters.AddWithValue("id", request.Id);
        insert.Parameters.AddWithValue("title", title);
        insert.Parameters.AddWithValue("body", body);
        insert.Parameters.AddWithValue("author", author);
        insert.Parameters.AddWithValue("topic", NpgsqlTypes.NpgsqlDbType.Text, (object?)topic ?? DBNull.Value);
        insert.Parameters.AddWithValue("status", status);
        insert.Parameters.AddWithValue("audience", audience);
        if (await insert.ExecuteNonQueryAsync(ct) == 0)
        {
            await using var existing = db.CreateCommand("""
                SELECT push_status FROM club_posts WHERE id = @id AND author_subject = @author
                AND title = @title AND body = @body AND alert_topic IS NOT DISTINCT FROM @topic
                AND push_audience = @audience
                """);
            foreach (var name in new[] { "id", "author", "title", "body", "topic", "audience" })
                existing.Parameters.Add(insert.Parameters[name].Clone());
            var saved = await existing.ExecuteScalarAsync(ct);
            return saved is string pushStatus ? Results.Ok(new { pushStatus }) : Results.Conflict();
        }
        if (topic is null) return Results.Ok(new { pushStatus = status });

        // Finish recording the push attempt if the mobile request disconnects after publication.
        using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(9));
        status = "failed";
        try
        {
            var end = Math.Min(body.Length, 160);
            if (char.IsHighSurrogate(body[end - 1])) end--;
            var preview = end == body.Length ? body : body[..end].TrimEnd() + "…";
            var message = new PushMessage(title, preview,
                new Dictionary<string, string> { ["type"] = "post", ["postId"] = request.Id.ToString() });
            if (push.Enabled)
            {
                if (audience == "all")
                {
                    // Topic subscribers may be signed out. The post itself requires membership.
                    var outcome = await push.SendAsync(message with
                    {
                        Topic = topic,
                        Title = "New Claymores club post",
                        Body = "Sign in to read the latest update.",
                    }, deadline.Token);
                    status = outcome == PushOutcome.Sent ? "sent" : "failed";
                }
                else
                {
                    status = await SendToMembersAsync(message, audience, topic, members, devices, push, loggerFactory, deadline.Token);
                }
            }
        }
        catch (Exception error) when (error is HttpRequestException or OperationCanceledException or NpgsqlException)
        {
            loggerFactory.CreateLogger("ClubPosts").LogWarning(error, "Push attempt for post {PostId} failed", request.Id);
        }
        using var saveDeadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        await using var update = db.CreateCommand("UPDATE club_posts SET push_status = @status WHERE id = @id");
        update.Parameters.AddWithValue("status", status);
        update.Parameters.AddWithValue("id", request.Id);
        await update.ExecuteNonQueryAsync(saveDeadline.Token);
        return Results.Ok(new { pushStatus = status });
    }

    private static async Task<string> SendToMembersAsync(PushMessage message, string audience, string topic,
        ClubMemberDirectory members, PushDevices devices, IPushSender sender, ILoggerFactory loggerFactory, CancellationToken deadline)
    {
        var active = await members.ListAsync(deadline);
        var roles = await members.RolesAsync(deadline);
        var devicesBySubject = await devices.TokensAsync(deadline, practice: topic == EventReminders.EventsTopic);
        var tokens = active.Where(member => IncludesRole(audience,
                roles.GetValueOrDefault(ClubInvitations.Normalize(member.Email), ClubRoles.Player)))
            .SelectMany(member => devicesBySubject[member.Subject])
            .Distinct(StringComparer.Ordinal).ToArray();
        if (tokens.Length == 0) return "no_recipients";

        var logger = loggerFactory.CreateLogger("ClubPosts");
        var sent = 0;
        await Parallel.ForEachAsync(tokens, new ParallelOptions { MaxDegreeOfParallelism = 8 }, async (token, _) =>
        {
            if (deadline.IsCancellationRequested) return;
            try
            {
                if (await sender.SendAsync(message with { Token = token }, deadline) == PushOutcome.Sent)
                    Interlocked.Increment(ref sent);
            }
            catch (Exception error) when (error is HttpRequestException or OperationCanceledException)
            {
                logger.LogWarning(error, "Push delivery to a club member could not be confirmed.");
            }
        });
        return sent == tokens.Length ? "sent" : sent > 0 ? "partial" : "failed";
    }

    internal static bool IncludesRole(string audience, string role) => audience switch
    {
        "players" => ClubRoles.Plays(role),
        "coaches" => role == ClubRoles.Coach,
        "players_and_coaches" => true, // The caller already selected active club members.
        _ => false,
    };
}
