using Npgsql;

internal static class DuesPushReminders
{
    internal static async Task<IResult> SendAsync(DuesLedger ledger, ClubMemberDirectory members, PushDevices devices,
        IPushSender sender, NpgsqlDataSource db, ILoggerFactory loggerFactory, CancellationToken ct)
    {
        if (!sender.Enabled) return Results.Problem("Push notifications are unavailable.", statusCode: 503);

        var activeMembers = (await members.ListAsync(ct)).Select(member => member.Subject).ToHashSet();
        var recipients = OutstandingMembers(await ledger.ListAsync(null, ct), activeMembers);
        var tokens = await devices.TokensAsync(ct, dues: true);
        var kind = $"dues-reminder:{MatchAvailability.TodayInOrlando():yyyy-MM-dd}";
        var message = new PushMessage("Claymores dues reminder",
            "You have a dues balance. Open the Club tab to review it.",
            new Dictionary<string, string> { ["type"] = "dues" });
        int notified = 0, alreadyReminded = 0, failed = 0;
        var eligible = recipients.Where(subject => tokens.Contains(subject)).ToArray();
        var logger = loggerFactory.CreateLogger(nameof(DuesPushReminders));
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
        deadline.CancelAfter(TimeSpan.FromSeconds(9));
        // Finish within the app's request timeout even if Firebase is slow.
        await Parallel.ForEachAsync(eligible, new ParallelOptions { MaxDegreeOfParallelism = 6, CancellationToken = ct },
            async (subject, worker) =>
            {
                if (deadline.IsCancellationRequested)
                {
                    Interlocked.Increment(ref failed);
                    return;
                }
                // One reminder per member per Orlando day, even if two admins send at once.
                await using var claim = db.CreateCommand("""
                    INSERT INTO push_sent (fixture_id, kind) VALUES (@recipient, @day)
                    ON CONFLICT DO NOTHING
                    """);
                var recipientKey = $"dues:{subject}";
                claim.Parameters.AddWithValue("recipient", recipientKey);
                claim.Parameters.AddWithValue("day", kind);
                if (await claim.ExecuteNonQueryAsync(worker) == 0)
                {
                    Interlocked.Increment(ref alreadyReminded);
                    return;
                }

                var sent = false;
                var uncertain = false;
                foreach (var token in tokens[subject])
                {
                    if (deadline.IsCancellationRequested) break;
                    try
                    {
                        var outcome = await sender.SendAsync(message with { Token = token }, deadline.Token);
                        sent |= outcome == PushOutcome.Sent;
                        if (outcome == PushOutcome.Unregistered) await devices.RemoveAsync(token, subject, worker);
                    }
                    catch (Exception error) when (error is HttpRequestException or OperationCanceledException)
                    {
                        uncertain = true;
                        logger.LogWarning(error, "A dues reminder could not be confirmed.");
                    }
                }
                if (sent)
                {
                    Interlocked.Increment(ref notified);
                    return;
                }

                Interlocked.Increment(ref failed);
                if (!uncertain)
                {
                    // Known failures can be retried. Keep ambiguous sends claimed to avoid a duplicate push.
                    await using var release = db.CreateCommand(
                        "DELETE FROM push_sent WHERE fixture_id = @recipient AND kind = @day");
                    release.Parameters.AddWithValue("recipient", recipientKey);
                    release.Parameters.AddWithValue("day", kind);
                    await release.ExecuteNonQueryAsync(worker);
                }
            });

        return Results.Ok(new { notified, alreadyReminded, noOptIn = recipients.Length - eligible.Length, failed });
    }
    internal static string[] OutstandingMembers(IEnumerable<DuesAssessment> assessments, IReadOnlySet<string> activeMembers) =>
        assessments.Where(dues => dues.BalanceCents > dues.PendingCheckoutCents && activeMembers.Contains(dues.PlayerSubject))
            .Select(dues => dues.PlayerSubject).Distinct().ToArray();
}
