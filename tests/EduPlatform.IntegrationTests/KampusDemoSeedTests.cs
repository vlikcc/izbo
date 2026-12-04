using System.Security.Cryptography;
using AuthService.Data;
using AuthService.Services;
using ClassroomService.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Shared.DTOs;
using Shared.Models;
using Shared.Seed;
using Shouldly;
using UserService.Data;

namespace EduPlatform.IntegrationTests;

/// <summary>
/// YZ Kampüs demo seed: the same accounts in Auth, User and Classroom databases, T.C. numbers added once the
/// keys exist, and nothing duplicated or overwritten on the next start.
/// </summary>
[Collection("postgres")]
public class KampusDemoSeedTests
{
    private static readonly string Password = "Kampus" + TestPasswords.Strong();

    private readonly PostgresFixture _postgres;

    public KampusDemoSeedTests(PostgresFixture postgres)
    {
        _postgres = postgres;
    }

    [SkippableFact]
    public async Task Demo_accounts_sign_in_with_their_number_and_a_second_run_changes_nothing()
    {
        Skip.If(!_postgres.Available, "Docker is not available for Testcontainers.");

        await using var db = await FreshAuthDbAsync();
        var protector = Protector(configured: true);

        await AuthDemoSeeder.SeedAsync(db, Enabled(), protector, NullLogger.Instance);
        await AuthDemoSeeder.SeedAsync(db, Enabled(), protector, NullLogger.Instance);

        (await db.Users.CountAsync()).ShouldBe(KampusDemoDirectory.Accounts.Count);
        (await db.NationalIdCredentials.CountAsync()).ShouldBe(KampusDemoDirectory.Accounts.Count);

        var options = Options.Create(new NationalIdOptions { LookupKey = LookupKey, EncryptionKey = EncryptionKey });
        var deniz = KampusDemoDirectory.Accounts.Single(a => a.Id == KampusDemoDirectory.Deniz);
        var login = new NationalIdAuthService(db, protector, options, CreateAuth(db), new NullAuditLogger(), TimeProvider.System, NullLogger<NationalIdAuthService>.Instance);
        var result = await login.LoginAsync(new NationalIdLoginRequest(deniz.NationalId, Password, "ogrenci"), ClientFingerprint.Unknown);

        result.Status.ShouldBe(NationalIdLoginStatus.Success);
        result.Auth!.User.Id.ShouldBe(deniz.Id);
    }

    [SkippableFact]
    public async Task Numbers_follow_when_the_keys_are_configured_later_and_passwords_are_not_reset()
    {
        Skip.If(!_postgres.Available, "Docker is not available for Testcontainers.");

        await using var db = await FreshAuthDbAsync();
        await AuthDemoSeeder.SeedAsync(db, Enabled(), Protector(configured: false), NullLogger.Instance);

        (await db.Users.CountAsync()).ShouldBe(KampusDemoDirectory.Accounts.Count);
        (await db.NationalIdCredentials.CountAsync()).ShouldBe(0);

        var ali = await db.Users.SingleAsync(u => u.Id == KampusDemoDirectory.Ali);
        ali.PasswordHash = "changed-by-user";
        await db.SaveChangesAsync();

        await AuthDemoSeeder.SeedAsync(db, Enabled(), Protector(configured: true), NullLogger.Instance);

        (await db.NationalIdCredentials.CountAsync()).ShouldBe(KampusDemoDirectory.Accounts.Count);
        (await db.Users.AsNoTracking().SingleAsync(u => u.Id == KampusDemoDirectory.Ali)).PasswordHash.ShouldBe("changed-by-user");
    }

    [SkippableFact]
    public async Task Nothing_is_created_when_disabled_or_the_password_is_weak()
    {
        Skip.If(!_postgres.Available, "Docker is not available for Testcontainers.");

        await using var db = await FreshAuthDbAsync();
        await AuthDemoSeeder.SeedAsync(db, new DemoSeedOptions { Enabled = false, Password = Password }, Protector(true), NullLogger.Instance);
        await AuthDemoSeeder.SeedAsync(db, new DemoSeedOptions { Enabled = true, Password = "kisa" }, Protector(true), NullLogger.Instance);

        (await db.Users.CountAsync()).ShouldBe(0);
    }

    [SkippableFact]
    public async Task Profiles_carry_grades_and_the_parent_follows_ali_and_zeynep()
    {
        Skip.If(!_postgres.Available, "Docker is not available for Testcontainers.");

        await using var db = new UserDbContext(new DbContextOptionsBuilder<UserDbContext>()
            .UseNpgsql(_postgres.ConnectionStringFor("kampus_demo_users"))
            .Options);
        await db.Database.EnsureCreatedAsync();
        await db.GuardianLinks.ExecuteDeleteAsync();
        await db.Users.ExecuteDeleteAsync();

        await UserDemoSeeder.SeedAsync(db, Enabled(), NullLogger.Instance);
        await UserDemoSeeder.SeedAsync(db, Enabled(), NullLogger.Instance);

        (await db.Users.CountAsync()).ShouldBe(KampusDemoDirectory.Accounts.Count);
        (await db.Users.SingleAsync(u => u.Id == KampusDemoDirectory.Deniz)).GradeLevel.ShouldBe(3);
        (await db.Users.SingleAsync(u => u.Id == KampusDemoDirectory.Teacher)).Role.ShouldBe(UserRole.Instructor);
        (await db.GuardianLinks.Where(l => l.ParentId == KampusDemoDirectory.Parent).Select(l => l.StudentId).ToListAsync())
            .ShouldBe([KampusDemoDirectory.Ali, KampusDemoDirectory.Zeynep], ignoreOrder: true);
    }

    [SkippableFact]
    public async Task The_teacher_owns_the_demo_classes_with_their_students()
    {
        Skip.If(!_postgres.Available, "Docker is not available for Testcontainers.");

        await using var db = new ClassroomDbContext(new DbContextOptionsBuilder<ClassroomDbContext>()
            .UseNpgsql(_postgres.ConnectionStringFor("kampus_demo_classrooms"))
            .Options);
        await db.Database.EnsureCreatedAsync();
        await db.Enrollments.ExecuteDeleteAsync();
        await db.Classrooms.ExecuteDeleteAsync();

        await ClassroomDemoSeeder.SeedAsync(db, Enabled(), NullLogger.Instance);
        await ClassroomDemoSeeder.SeedAsync(db, Enabled(), NullLogger.Instance);

        (await db.Classrooms.CountAsync()).ShouldBe(KampusDemoDirectory.Classrooms.Count);
        (await db.Classrooms.AllAsync(c => c.InstructorId == KampusDemoDirectory.Teacher)).ShouldBeTrue();
        (await db.Enrollments.CountAsync()).ShouldBe(KampusDemoDirectory.Classrooms.Sum(c => c.StudentIds.Count));
        (await db.Enrollments.Where(e => e.StudentId == KampusDemoDirectory.Deniz).Select(e => e.ClassroomId).SingleAsync())
            .ShouldBe(KampusDemoDirectory.Classrooms.Single(c => c.Name == "3-A").Id);
    }

    private static DemoSeedOptions Enabled() => new() { Enabled = true, Password = Password };

    private static NationalIdProtector Protector(bool configured) => new(Options.Create(new NationalIdOptions
    {
        LookupKey = configured ? LookupKey : null,
        EncryptionKey = configured ? EncryptionKey : null
    }));

    private async Task<AuthDbContext> FreshAuthDbAsync()
    {
        var db = new AuthDbContext(new DbContextOptionsBuilder<AuthDbContext>()
            .UseNpgsql(_postgres.ConnectionStringFor("kampus_demo_auth"))
            .Options);
        await db.Database.MigrateAsync();
        await db.NationalIdLoginThrottles.ExecuteDeleteAsync();
        await db.NationalIdCredentials.ExecuteDeleteAsync();
        await db.RefreshTokens.ExecuteDeleteAsync();
        await db.Users.ExecuteDeleteAsync();
        return db;
    }

    private static AuthenticationService CreateAuth(AuthDbContext db) => new(
        db,
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["JWT:Secret"] = "unit-test-secret-key-32-characters!",
            ["JWT:Issuer"] = "EduPlatform",
            ["JWT:Audience"] = "EduPlatformUsers"
        }).Build(),
        new NullAccountEmailService(),
        new NullAuditLogger(),
        new RecordingAccountDirectoryClient(),
        NullLogger<AuthenticationService>.Instance);

    private static readonly string LookupKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
    private static readonly string EncryptionKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
}
