using Xunit;

public class DuesPushReminderTests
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

    private static DuesAssessment Assessment(string subject, int balance, int pending = 0) =>
        new(Guid.NewGuid(), subject, "Season dues", 5_000, null, 5_000 - balance, balance, pending);
}
