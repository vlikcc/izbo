using AuthService.Models;
using AuthService.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Shared.Seed;

namespace AuthService.Data;

/// <summary>
/// YZ Kampüs demo accounts in the Auth database: sign-in by user name (<c>demo.ali</c> …) and, once the
/// NationalId keys are set, by T.C. Kimlik No. Runs at every start and only adds what is missing, so keys
/// configured later still get the numbers; existing accounts (and changed passwords) are never touched.
/// </summary>
public static class AuthDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var sp = scope.ServiceProvider;
        await SeedAsync(
            sp.GetRequiredService<AuthDbContext>(),
            sp.GetRequiredService<IOptions<DemoSeedOptions>>().Value,
            sp.GetRequiredService<INationalIdProtector>(),
            sp.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(AuthDemoSeeder)));
    }

    public static async Task SeedAsync(AuthDbContext context, DemoSeedOptions options, INationalIdProtector protector, ILogger logger)
    {
        ArgumentNullException.ThrowIfNull(context);
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(protector);
        ArgumentNullException.ThrowIfNull(logger);

        if (options.Problem() is { } problem)
        {
            if (options.Enabled)
            {
                logger.LogError("Demo seed skipped: {Reason}.", problem);
            }

            return;
        }

        var ids = KampusDemoDirectory.Accounts.Select(a => a.Id).ToList();
        var usernames = KampusDemoDirectory.Accounts.Select(a => a.Username).ToList();
        var existing = await context.Users
            .Where(u => ids.Contains(u.Id) || (u.Username != null && usernames.Contains(u.Username)))
            .Select(u => new { u.Id, u.Username })
            .ToListAsync();

        var added = 0;
        foreach (var account in KampusDemoDirectory.Accounts)
        {
            if (existing.Any(u => u.Id == account.Id))
            {
                continue;
            }

            if (existing.Any(u => u.Username == account.Username))
            {
                logger.LogWarning("Demo account {Username} skipped: the user name belongs to another account.", account.Username);
                continue;
            }

            context.Users.Add(KampusDemoDirectory.CreateUser(account, BCrypt.Net.BCrypt.HashPassword(options.Password)));
            added++;
        }

        await context.SaveChangesAsync();

        var numbered = 0;
        if (protector.IsConfigured)
        {
            numbered = await AddNationalIdsAsync(context, protector, logger);
        }
        else
        {
            logger.LogWarning("Demo accounts have no T.C. numbers yet: NationalId keys are not configured.");
        }

        if (added > 0 || numbered > 0)
        {
            logger.LogInformation("Demo seed: {Added} accounts and {Numbered} T.C. numbers added.", added, numbered);
        }
    }

    private static async Task<int> AddNationalIdsAsync(AuthDbContext context, INationalIdProtector protector, ILogger logger)
    {
        var ids = KampusDemoDirectory.Accounts.Select(a => a.Id).ToList();
        var present = await context.Users.Where(u => ids.Contains(u.Id)).Select(u => u.Id).ToListAsync();
        var numbered = await context.NationalIdCredentials.Where(c => ids.Contains(c.UserId)).Select(c => c.UserId).ToListAsync();

        var added = 0;
        foreach (var account in KampusDemoDirectory.Accounts.Where(a => present.Contains(a.Id) && !numbered.Contains(a.Id)))
        {
            var hash = protector.LookupHash(account.NationalId);
            if (await context.NationalIdCredentials.AnyAsync(c => c.LookupHash == hash))
            {
                logger.LogWarning("Demo account {Username} gets no T.C. number: it is assigned to another account.", account.Username);
                continue;
            }

            context.NationalIdCredentials.Add(new NationalIdCredential
            {
                UserId = account.Id,
                LookupHash = hash,
                Ciphertext = protector.Encrypt(account.NationalId)
            });
            added++;
        }

        await context.SaveChangesAsync();
        return added;
    }
}
