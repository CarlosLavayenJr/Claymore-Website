using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;

namespace Claymores.Api.Tests;

public sealed class ClubPostAudienceTests(PostgresDatabase database) : IClassFixture<PostgresDatabase>
{
    [Fact]
    public async Task Defaults_to_players_and_only_explicit_all_uses_a_topic()
    {
        database.SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        var sender = new RecordingSender();
        var settings = JoinRequestTests.Settings(database.ConnectionString!, 10_000);
        settings["Authentication:Google:AdminEmails:0"] = "audience-owner@example.com";
        await using var factory = ApiFactory.With(settings, services =>
        {
            JoinRequestTests.Fakes(services);
            services.AddSingleton<IPushSender>(sender);
        });
        using var client = factory.CreateClient();
        var invites = factory.Services.GetRequiredService<ClubInvitations>();

        async Task<string> SignIn(string name, string? role)
        {
            var email = $"audience-{name}@example.com";
            if (role is not null) await invites.UpsertAsync(email, role, "test", ct);
            using var response = await client.PostAsJsonAsync("/v1/auth/mobile/google",
                new { idToken = FakeGoogleValidator.Token($"audience-{name}", email) }, ct);
            response.EnsureSuccessStatusCode();
            using var json = await response.Content.ReadFromJsonAsync<JsonDocument>(ct);
            return json!.RootElement.GetProperty("accessToken").GetString()!;
        }

        async Task<HttpResponseMessage> Post(string path, string authToken, object data)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, path);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", authToken);
            request.Content = JsonContent.Create(data);
            return await client.SendAsync(request, ct);
        }

        var owner = await SignIn("owner", null);
        var player = await SignIn("player", ClubRoles.Player);
        var coach = await SignIn("coach", ClubRoles.Coach);
        var practiceOnly = await SignIn("practice", ClubRoles.Player);
        foreach (var (token, auth, matches, practice) in new[]
        {
            ("player-device", player, true, false),
            ("coach-device", coach, true, false),
            ("practice-device", practiceOnly, false, true),
        })
        {
            using var registered = await Post("/v1/me/devices", auth,
                new { token, platform = "ios", matchAlerts = matches, practiceAlerts = practice });
            Assert.Equal(HttpStatusCode.NoContent, registered.StatusCode);
        }

        const string endpoint = "/v1/club-posts/targeted";
        var id = Guid.NewGuid();
        var byDefault = new { id, title = "Matchday", body = "Bring boots", alert = "matches" };
        using var denied = await Post(endpoint, coach, byDefault);
        Assert.Equal(HttpStatusCode.Forbidden, denied.StatusCode);
        using var first = await Post(endpoint, owner, byDefault);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal("player-device", Assert.Single(sender.Messages).Token);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/v1/club-posts", ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/v1/club-posts/players", ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync($"/v1/club-posts/{id}", ct)).StatusCode);
        using var coachWeb = new HttpRequestMessage(HttpMethod.Get, "/v1/club-posts/players");
        coachWeb.Headers.Authorization = new AuthenticationHeaderValue("Bearer", coach);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(coachWeb, ct)).StatusCode);
        using var coachApp = new HttpRequestMessage(HttpMethod.Get, $"/v1/club-posts/{id}");
        coachApp.Headers.Authorization = new AuthenticationHeaderValue("Bearer", coach);
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(coachApp, ct)).StatusCode);
        using var playerWeb = new HttpRequestMessage(HttpMethod.Get, "/v1/club-posts/players");
        playerWeb.Headers.Authorization = new AuthenticationHeaderValue("Bearer", player);
        using var feed = await client.SendAsync(playerWeb, ct);
        Assert.Equal(HttpStatusCode.OK, feed.StatusCode);
        Assert.True(feed.Headers.CacheControl?.NoStore);
        Assert.Contains("Matchday", await feed.Content.ReadAsStringAsync(ct));
        using var repeat = await Post(endpoint, owner, byDefault);
        Assert.Equal(HttpStatusCode.OK, repeat.StatusCode);
        Assert.Single(sender.Messages);
        using var conflicting = await Post(endpoint, owner, new { byDefault.id, byDefault.title, byDefault.body,
            byDefault.alert, audience = "all" });
        Assert.Equal(HttpStatusCode.Conflict, conflicting.StatusCode);

        foreach (var (audience, alert, expectedDevices, expectedTopic) in new[]
        {
            ("coaches", "matches", new[] { "coach-device" }, (string?)null),
            ("players_and_coaches", "matches", new[] { "coach-device", "player-device" }, null),
            ("players", "practice", new[] { "practice-device" }, null),
            ("all", "matches", Array.Empty<string>(), MatchReminders.MatchesTopic),
        })
        {
            sender.Messages.Clear();
            using var result = await Post(endpoint, owner, new { id = Guid.NewGuid(), title = "Club update",
                body = "Details in the post.", alert, audience });
            Assert.Equal(HttpStatusCode.OK, result.StatusCode);
            Assert.Equal(expectedDevices, sender.Messages.Select(m => m.Token).OfType<string>().Order().ToArray());
            Assert.Equal(expectedTopic, sender.Messages.Select(m => m.Topic).OfType<string>().SingleOrDefault());
            if (expectedTopic is not null)
            {
                var broadcast = Assert.Single(sender.Messages);
                Assert.Equal("New Claymores club post", broadcast.Title);
                Assert.DoesNotContain("Details in the post.", broadcast.Body);
            }
        }
    }

    private sealed class RecordingSender : IPushSender
    {
        public ConcurrentQueue<PushMessage> Messages { get; } = new();
        public bool Enabled => true;
        public Task<PushOutcome> SendAsync(PushMessage message, CancellationToken ct)
        {
            Messages.Enqueue(message);
            return Task.FromResult(PushOutcome.Sent);
        }
    }
}
