using Shared.Models;
using Shared.Security;

namespace Shared.Seed;

/// <summary>
/// YZ Kampüs demo accounts (the prototype's sample school), created when <c>DemoSeed:Enabled=true</c>.
/// The password comes from configuration (<c>DemoSeed:Password</c>, env <c>DEMO_SEED_PASSWORD</c>) and is never
/// kept in the repository; one password is shared by every demo account.
/// </summary>
public sealed class DemoSeedOptions
{
    public const string SectionName = "DemoSeed";

    public bool Enabled { get; set; }

    public string Password { get; set; } = "";

    /// <summary>Why the demo seed must not run, or null when it may.</summary>
    public string? Problem() =>
        !Enabled ? "DemoSeed:Enabled=false"
        : string.IsNullOrWhiteSpace(Password) ? "DemoSeed:Password is empty"
        : KampusPasswordRules.Validate(Password) is not null ? "DemoSeed:Password does not meet the YZ Kampüs password rules"
        : null;
}

/// <param name="NationalId">Test numbers that pass the checksum (10000001xxx); they belong to no real person.</param>
public sealed record DemoAccount(
    Guid Id,
    string Username,
    string FirstName,
    string LastName,
    UserRole Role,
    string NationalId,
    int? GradeLevel = null);

public sealed record DemoClassroom(Guid Id, string Name, Guid InstructorId, IReadOnlyList<Guid> StudentIds);

public sealed record DemoGuardianLink(Guid Id, Guid ParentId, Guid StudentId);

/// <summary>
/// One list for every service, with fixed IDs so the Auth, User and Classroom databases agree on who is who.
/// Mirrors <c>buildSeed()</c> in frontend/src/kampus/core/data.ts, except Deniz: the prototype's 12345678910
/// fails the checksum (accepted only with NationalId:AllowDemoNumbers), so the server uses 12345678950.
/// </summary>
public static class KampusDemoDirectory
{
    public static readonly Guid Ali = Id(1);
    public static readonly Guid Mert = Id(2);
    public static readonly Guid Elif = Id(3);
    public static readonly Guid Zeynep = Id(4);
    public static readonly Guid Can = Id(5);
    public static readonly Guid Defne = Id(6);
    public static readonly Guid Deniz = Id(7);
    public static readonly Guid Ada = Id(8);
    public static readonly Guid Teacher = Id(9);
    public static readonly Guid Parent = Id(10);

    public static IReadOnlyList<DemoAccount> Accounts { get; } =
    [
        new(Ali, "demo.ali", "Ali", "Kaya", UserRole.Student, "10000001068", 1),
        new(Mert, "demo.mert", "Mert", "Aydın", UserRole.Student, "10000001136", 1),
        new(Elif, "demo.elif", "Elif", "Şahin", UserRole.Student, "10000001204", 1),
        new(Zeynep, "demo.zeynep", "Zeynep", "Kaya", UserRole.Student, "10000001372", 3),
        new(Can, "demo.can", "Can", "Öztürk", UserRole.Student, "10000001440", 3),
        new(Defne, "demo.defne", "Defne", "Arslan", UserRole.Student, "10000001518", 3),
        new(Deniz, "demo.deniz", "Deniz", "Yıldız", UserRole.Student, "12345678950", 3),
        new(Ada, "demo.ada", "Ada", "Koç", UserRole.Student, "10000001754", 3),
        new(Teacher, "demo.ogretmen", "Ayşe", "Yılmaz", UserRole.Instructor, "10000001822"),
        new(Parent, "demo.veli", "Selin", "Kaya", UserRole.Parent, "10000001990"),
    ];

    /// <summary>The prototype's 3-C has no teacher, so it is left out; Ada is a grade-3 student without a class.</summary>
    public static IReadOnlyList<DemoClassroom> Classrooms { get; } =
    [
        new(Id(101), "1-A", Teacher, [Ali, Mert, Elif]),
        new(Id(102), "3-A", Teacher, [Deniz]),
        new(Id(103), "3-B", Teacher, [Zeynep, Can, Defne]),
    ];

    public static IReadOnlyList<DemoGuardianLink> GuardianLinks { get; } =
    [
        new(Id(201), Parent, Ali),
        new(Id(202), Parent, Zeynep),
    ];

    public static User CreateUser(DemoAccount account, string passwordHash)
    {
        ArgumentNullException.ThrowIfNull(account);
        return new User
        {
            Id = account.Id,
            Username = account.Username,
            PasswordHash = passwordHash,
            FirstName = account.FirstName,
            LastName = account.LastName,
            Role = account.Role,
            GradeLevel = account.GradeLevel,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };
    }

    // 6b616d70 = "kamp": recognisable in a database and clear of the admin's aaaaaaaa-… ID.
    private static Guid Id(int n) => Guid.Parse($"6b616d70-0000-4000-8000-{n:D12}");
}
