using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace Claymores.Api.Tests;

public sealed class DatabaseUrlTests
{
    [Fact]
    public void Converts_a_render_internal_url()
    {
        var builder = new NpgsqlConnectionStringBuilder(
            Hosting.FromDatabaseUrl("postgresql://claymores_user:p%40ss%2Fword@dpg-abc123-a/claymores"));

        Assert.Equal("dpg-abc123-a", builder.Host);
        Assert.Equal(5432, builder.Port);
        Assert.Equal("claymores", builder.Database);
        Assert.Equal("claymores_user", builder.Username);
        Assert.Equal("p@ss/word", builder.Password);
        Assert.Equal(SslMode.Prefer, builder.SslMode);
    }

    [Fact]
    public void Honors_port_and_sslmode()
    {
        var builder = new NpgsqlConnectionStringBuilder(
            Hosting.FromDatabaseUrl("postgres://u:p@ep-cool.us-east-2.aws.neon.tech:6543/neondb?sslmode=require&channel_binding=require"));

        Assert.Equal(6543, builder.Port);
        Assert.Equal(SslMode.Require, builder.SslMode);
    }

    [Theory]
    [InlineData("mysql://u:p@host/db")]
    [InlineData("postgres://host/db")]
    [InlineData("not a url")]
    public void Rejects_unusable_urls(string url) =>
        Assert.Throws<InvalidOperationException>(() => Hosting.FromDatabaseUrl(url));

    [Fact]
    public void Prefers_the_explicit_connection_string()
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:Claymores"] = "Host=explicit;Database=db;Username=u",
            ["DATABASE_URL"] = "postgres://u:p@fromurl/db",
        }).Build();

        Assert.Equal("Host=explicit;Database=db;Username=u", Hosting.ResolveConnectionString(configuration));
    }
}

public sealed class ConfiguredRoleTests
{
    private static readonly IConfiguration Configuration = new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Authentication:Google:AdminEmails:0"] = "Captain@Example.com",
            ["Authentication:Google:PlayerEmails:0"] = "player@example.com",
            ["Authentication:Google:PlayerEmails:1"] = "captain@example.com",
        }).Build();

    [Theory]
    [InlineData("captain@example.com", "superadmin")]
    [InlineData("PLAYER@example.com", "player")]
    [InlineData("stranger@example.com", null)]
    public async Task Resolves_roles_from_configuration(string email, string? expected) =>
        Assert.Equal(expected, await ClubRoles.ResolveAsync(Identities.Google(email), Configuration, null,
            TestContext.Current.CancellationToken));

    [Fact]
    public async Task Rejects_unverified_email() =>
        Assert.Null(await ClubRoles.ResolveAsync(Identities.Google("captain@example.com", verified: false),
            Configuration, null, TestContext.Current.CancellationToken));

    [Theory]
    [InlineData("someone@example.com", true)]
    [InlineData("a@b", true)]
    [InlineData("no-at-sign", false)]
    [InlineData("two@@example.com", false)]
    [InlineData("trailing@", false)]
    [InlineData("has space@example.com", false)]
    public void Validates_invitation_emails(string email, bool valid) =>
        Assert.Equal(valid, ClubInvitations.IsValidEmail(email));

    [Fact]
    public void Alumni_are_members_who_play_but_pay_no_dues()
    {
        Assert.Contains(ClubRoles.Alumni, ClubInvitations.Roles);
        Assert.Equal(new[] { "alumni", "player" }, ClubRoles.Claims(ClubRoles.Alumni));
        Assert.True(ClubRoles.Plays(ClubRoles.Alumni));
        Assert.False(ClubRoles.IsStaff(ClubRoles.Alumni));
        Assert.False(ClubRoles.PaysDues(ClubRoles.Alumni));
        Assert.False(ClubRoles.PaysDues(ClubRoles.Coach));
        Assert.True(ClubRoles.PaysDues(ClubRoles.Player));
    }

    [Fact]
    public void Non_playing_emails_match_case_insensitively_and_grant_no_invitation()
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Authentication:Google:NonPlayingEmails:0"] = "Review@Example.com",
        }).Build();
        Assert.True(ClubRoles.IsNonPlaying(configuration, "review@example.com"));
        Assert.False(ClubRoles.IsNonPlaying(configuration, "player@example.com"));
        Assert.False(ClubRoles.IsNonPlaying(configuration, null));
        Assert.Empty(ClubRoles.ConfiguredEmails(configuration));
        Assert.Equal(new[] { "review@example.com" }, ClubRoles.ConfiguredEmails(configuration, "NonPlayingEmails"));
    }

    [Fact]
    public void An_alumni_identity_reads_as_alumni()
    {
        var identity = new System.Security.Claims.ClaimsIdentity("test", "name", "role");
        ClubRoles.SetClaims(identity, "role", ClubRoles.Alumni);
        var user = new System.Security.Claims.ClaimsPrincipal(identity);
        Assert.Equal(ClubRoles.Alumni, ClubRoles.Of(user));
        Assert.True(user.IsInRole(ClubRoles.Player)); // So member endpoints let them in.
    }
}

public sealed class MatchCalendarTests
{
    private static JsonElement Payload(string json) => JsonDocument.Parse(json).RootElement.Clone();

    [Fact]
    public void Calendar_has_timed_all_day_and_scored_matches_and_skips_cancelled()
    {
        var ics = MatchCalendar.Build([
            Payload("""{"id":"m1","date":"2027-01-23","homeTeam":"Central Florida Claymores","awayTeam":"Lakeland Lancers","kickoffTime":"1:00 PM","venue":"Trotters Park, Winter Garden","competition":"D3"}"""),
            Payload("""{"id":"m2","date":"2027-02-06","homeTeam":"Orlando Otters","awayTeam":"Central Florida Claymores"}"""),
            Payload("""{"id":"m3","date":"2026-03-21","homeTeam":"Lakeland Lancers","awayTeam":"Central Florida Claymores","homeScore":12,"awayScore":82,"status":"played"}"""),
            Payload("""{"id":"m4","date":"2027-03-01","homeTeam":"Central Florida Claymores","awayTeam":"Tampa","status":"cancelled"}"""),
        ], new DateTimeOffset(2026, 11, 25, 12, 0, 0, TimeSpan.Zero));

        Assert.StartsWith("BEGIN:VCALENDAR\r\n", ics);
        Assert.EndsWith("END:VCALENDAR\r\n", ics);
        // 1:00 PM in Orlando on Jan 23 (EST, UTC-5) is 18:00 UTC.
        Assert.Contains("DTSTART:20270123T180000Z\r\n", ics);
        Assert.Contains("DTEND:20270123T200000Z\r\n", ics);
        Assert.Contains("SUMMARY:Claymores vs Lakeland Lancers\r\n", ics);
        Assert.Contains("LOCATION:Trotters Park\\, Winter Garden\r\n", ics);
        Assert.Contains("DTSTART;VALUE=DATE:20270206\r\n", ics);
        Assert.Contains("SUMMARY:Lakeland Lancers vs Claymores (12–82)", ics);
        Assert.DoesNotContain("m4@", ics);
        Assert.All(ics.Split("\r\n"), line => Assert.True(System.Text.Encoding.UTF8.GetByteCount(line) <= 75));
    }
}

public sealed class EventRemindersTests
{
    private static readonly JsonElement Practices = JsonDocument.Parse("""
        [
          {"id":"weekly","eventType":"practice","recurring":true,"title":"Weekly Practice","startDate":"2026-09-17"},
          {"id":"sweater","eventType":"event","title":"Ugly Sweater Party","startDate":"2026-12-19",
           "time":"7:00 PM","venue":"Harp and Celt","address":"25 S Magnolia Ave"},
          {"id":"tampa","eventType":"festival","title":"Tampa Rugby Festival","startDate":"2026-12-12"},
          {"id":"banquet","eventType":"practice","recurring":false,"title":"Banquet","startDate":"2027-05-22",
           "address":"8005 International Dr"},
          {"id":"broken","eventType":"event","title":"No date"}
        ]
        """).RootElement;

    [Fact]
    public void Lists_one_off_events_and_leaves_match_listed_festivals_to_match_reminders()
    {
        var events = EventReminders.Parse(Practices, new HashSet<DateOnly> { new(2026, 12, 12) });
        Assert.Equal(["sweater", "banquet"], events.Select(e => e.Id));
        Assert.Equal("Harp and Celt", events[0].Place);
        Assert.Equal("8005 International Dr", events[1].Place);
        Assert.Contains(EventReminders.Parse(Practices, new HashSet<DateOnly>()), e => e.Id == "tampa");
    }

    [Fact]
    public void Announces_new_events_and_reminds_the_day_before()
    {
        var events = EventReminders.Parse(Practices, new HashSet<DateOnly> { new(2026, 12, 12) });

        var announced = Assert.Single(EventReminders.Plan(events, new DateOnly(2026, 11, 30)));
        Assert.Equal(("sweater", "event-new", "New club event"), (announced.Event.Id, announced.Kind, announced.Title));
        Assert.Equal("Ugly Sweater Party: Sat Dec 19, 7:00 PM, Harp and Celt.", announced.Body);

        var tomorrow = Assert.Single(EventReminders.Plan(events, new DateOnly(2026, 12, 18)));
        Assert.Equal("event-tomorrow", tomorrow.Kind);
        Assert.Equal("Ugly Sweater Party is tomorrow, 7:00 PM, Harp and Celt.", tomorrow.Body);

        // Not on the day itself, after it, or more than 60 days out (the May banquet in November).
        Assert.Empty(EventReminders.Plan(events, new DateOnly(2026, 12, 19)));
        Assert.Empty(EventReminders.Plan(events, new DateOnly(2026, 12, 20)));
    }
}
