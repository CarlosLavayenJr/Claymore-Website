using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Claymores.Api.Tests;

public class DuesPushReminderTests(PostgresDatabase database) : IClassFixture<PostgresDatabase>
{
    [Fact]
    public void Only_active_members_with_a_balance_outside_pending_payment_are_reminded_once()
    {
        var recipients = DuesPushReminders.OutstandingMembers([
            Assessment("partial", balance: 2_500),
            Assessment("partial", balance: 500),
            Assessment("paid", balance: 0),
            Assessment("pending", balance: 5_000, pending: 5_000),
            Assessment("former", balance: 5_000),
        ], new HashSet<string> { "partial", "paid", "pending" });

        Assert.Equal(["partial"], recipients);
    }

    [Fact]
    public async Task Personal_dues_opt_in_is_separate_and_does_not_follow_a_device_to_another_member()
    {
        database.SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        await using var dataSource = database.CreateDataSource();
        await new DatabaseMigrator(dataSource, NullLogger<DatabaseMigrator>.Instance).MigrateAsync(ct);
        var devices = new PushDevices(dataSource);

        await devices.RegisterAsync("shared-phone", "ios", "first", false, true, ct);
        Assert.Empty((await devices.TokensAsync(ct))["first"]);
        Assert.Equal(["shared-phone"], (await devices.TokensAsync(ct, dues: true))["first"]);

        await devices.RegisterAsync("shared-phone", "ios", "second", null, null, ct);
        Assert.Empty((await devices.TokensAsync(ct, dues: true))["first"]);
        Assert.Empty((await devices.TokensAsync(ct, dues: true))["second"]);
        Assert.Equal(["shared-phone"], (await devices.TokensAsync(ct))["second"]);
    }

    private static DuesAssessment Assessment(string subject, int balance, int pending = 0) =>
        new(Guid.NewGuid(), subject, "Season dues", 5_000, null, 5_000 - balance, balance, pending);
}
