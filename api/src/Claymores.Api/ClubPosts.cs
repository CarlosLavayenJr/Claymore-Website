using System.Security.Claims;
using Npgsql;

internal static class ClubPosts
{
    private sealed record PublishRequest(Guid Id, string? Title, string? Body, string? Alert);
    private sealed record Post(Guid Id, string Title, string Body, DateTime PublishedAt);

    public static void Map(WebApplication app)
    {
        var posts = app.MapGroup("/v1/club-posts").WithTags("Club posts");
        posts.MapGet("/", async (NpgsqlDataSource db, CancellationToken ct) =>
        {
            await using var command = db.CreateCommand("""
                SELECT id, title, body, published_at FROM club_posts
                ORDER BY published_at DESC, id DESC LIMIT 50
                """);
            await using var reader = await command.ExecuteReaderAsync(ct);
            var result = new List<Post>();
            while (await reader.ReadAsync(ct)) result.Add(Read(reader));
            return Results.Ok(result);
        });
        posts.MapGet("/{id:guid}", async (Guid id, NpgsqlDataSource db, CancellationToken ct) =>
        {
            await using var command = db.CreateCommand(
                "SELECT id, title, body, published_at FROM club_posts WHERE id = @id");
            command.Parameters.AddWithValue("id", id);
            await using var reader = await command.ExecuteReaderAsync(ct);
            return await reader.ReadAsync(ct) ? Results.Ok(Read(reader)) : Results.NotFound();
        });
        posts.MapPost("/", PublishAsync)
            .RequireAuthorization(GoogleSignIn.AdminPolicy)
            .AddEndpointFilter(SameOriginGuard.Filter);
    }

    private static Post Read(NpgsqlDataReader reader) =>
        new(reader.GetGuid(0), reader.GetString(1), reader.GetString(2), reader.GetDateTime(3));

    private static async Task<IResult> PublishAsync(PublishRequest request, ClaimsPrincipal user,
        NpgsqlDataSource db, IPushSender push, ILoggerFactory loggerFactory, CancellationToken ct)
    {
        if (!user.IsInRole(ClubRoles.SuperAdmin)) return Results.Forbid();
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
            INSERT INTO club_posts (id, title, body, author_subject, alert_topic, push_status)
            VALUES (@id, @title, @body, @author, @topic, @status)
            ON CONFLICT (id) DO NOTHING
            """);
        var author = user.FindFirstValue("sub")!;
        insert.Parameters.AddWithValue("id", request.Id);
        insert.Parameters.AddWithValue("title", title);
        insert.Parameters.AddWithValue("body", body);
        insert.Parameters.AddWithValue("author", author);
        insert.Parameters.AddWithValue("topic", NpgsqlTypes.NpgsqlDbType.Text, (object?)topic ?? DBNull.Value);
        insert.Parameters.AddWithValue("status", status);
        if (await insert.ExecuteNonQueryAsync(ct) == 0)
        {
            await using var existing = db.CreateCommand("""
                SELECT push_status FROM club_posts WHERE id = @id AND author_subject = @author
                AND title = @title AND body = @body AND alert_topic IS NOT DISTINCT FROM @topic
                """);
            foreach (var name in new[] { "id", "author", "title", "body", "topic" })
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
            var outcome = await push.SendAsync(new PushMessage(title, preview,
                new Dictionary<string, string> { ["type"] = "post", ["postId"] = request.Id.ToString() },
                Topic: topic), deadline.Token);
            if (outcome == PushOutcome.Sent) status = "sent";
        }
        catch (Exception error) when (error is HttpRequestException or OperationCanceledException)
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
}
