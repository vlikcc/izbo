using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Shared.Models;
using Shared.Seed;

namespace UserService.Data;

/// <summary>
/// Profiles of the YZ Kampüs demo accounts (grade levels decide which Kampüs courses a student sees) and the
/// demo parent's links to Ali and Zeynep. Only adds what is missing; same IDs as <see cref="KampusDemoDirectory"/>.
/// </summary>
public static class UserDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var sp = scope.ServiceProvider;
        await SeedAsync(
            sp.GetRequiredService<UserDbContext>(),
            sp.GetRequiredService<IOptions<DemoSeedOptions>>().Value,
            sp.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(UserDemoSeeder)));
    }

    public static async Task SeedAsync(UserDbContext context, DemoSeedOptions options, ILogger logger)
    {
        ArgumentNullException.ThrowIfNull(context);
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(logger);

        if (options.Problem() is not null)
        {
            return; // AuthService logs why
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
            if (existing.Any(u => u.Id == account.Id || u.Username == account.Username))
            {
                continue;
            }

            context.Users.Add(KampusDemoDirectory.CreateUser(account, BCrypt.Net.BCrypt.HashPassword(options.Password)));
            added++;
        }

        await context.SaveChangesAsync();

        var present = await context.Users.Where(u => ids.Contains(u.Id)).Select(u => u.Id).ToListAsync();
        var linkIds = KampusDemoDirectory.GuardianLinks.Select(l => l.Id).ToList();
        var linked = await context.GuardianLinks
            .Where(l => linkIds.Contains(l.Id) || (ids.Contains(l.ParentId) && ids.Contains(l.StudentId)))
            .Select(l => new { l.Id, l.ParentId, l.StudentId })
            .ToListAsync();

        var links = 0;
        foreach (var link in KampusDemoDirectory.GuardianLinks)
        {
            if (!present.Contains(link.ParentId) || !present.Contains(link.StudentId)
                || linked.Any(l => l.Id == link.Id || (l.ParentId == link.ParentId && l.StudentId == link.StudentId)))
            {
                continue;
            }

            context.GuardianLinks.Add(new GuardianLink { Id = link.Id, ParentId = link.ParentId, StudentId = link.StudentId });
            links++;
        }

        await context.SaveChangesAsync();

        if (added > 0 || links > 0)
        {
            logger.LogInformation("Demo seed: {Added} profiles and {Links} guardian links added.", added, links);
        }
    }
}
