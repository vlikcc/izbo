using Shared.Models;
using Shared.Security;
using Shared.Seed;
using Shared.Text;
using Shouldly;

namespace EduPlatform.UnitTests;

/// <summary>The demo school must be usable as-is: valid numbers, unique keys, consistent roles across services.</summary>
public class KampusDemoDirectoryTests
{
    [Fact]
    public void Every_demo_number_passes_the_checksum_and_is_unique()
    {
        var numbers = KampusDemoDirectory.Accounts.Select(a => a.NationalId).ToList();

        numbers.ShouldAllBe(n => TurkishNationalId.HasValidChecksum(n));
        numbers.Distinct().Count().ShouldBe(numbers.Count);
    }

    [Fact]
    public void Ids_and_user_names_are_unique_and_user_names_are_valid()
    {
        var accounts = KampusDemoDirectory.Accounts;

        accounts.Select(a => a.Id).Distinct().Count().ShouldBe(accounts.Count);
        accounts.Select(a => a.Username).Distinct().Count().ShouldBe(accounts.Count);
        accounts.ShouldAllBe(a => UsernameRules.IsValid(a.Username));
    }

    [Fact]
    public void Students_have_a_grade_and_others_do_not()
    {
        KampusDemoDirectory.Accounts.ShouldAllBe(a =>
            a.Role == UserRole.Student ? a.GradeLevel >= 1 && a.GradeLevel <= 12 : a.GradeLevel == null);
    }

    [Fact]
    public void Classes_are_taught_by_an_instructor_and_hold_only_students()
    {
        var byId = KampusDemoDirectory.Accounts.ToDictionary(a => a.Id);

        foreach (var classroom in KampusDemoDirectory.Classrooms)
        {
            byId[classroom.InstructorId].Role.ShouldBe(UserRole.Instructor);
            classroom.StudentIds.ShouldAllBe(id => byId[id].Role == UserRole.Student);
        }
    }

    [Fact]
    public void Guardian_links_join_a_parent_to_a_student()
    {
        var byId = KampusDemoDirectory.Accounts.ToDictionary(a => a.Id);

        KampusDemoDirectory.GuardianLinks.ShouldAllBe(l =>
            byId[l.ParentId].Role == UserRole.Parent && byId[l.StudentId].Role == UserRole.Student);
    }

    [Fact]
    public void The_seed_runs_only_when_enabled_with_a_password_the_kampus_rules_accept()
    {
        var strong = "Kampus" + Guid.NewGuid().ToString("N")[..6] + "7";

        new DemoSeedOptions { Enabled = false, Password = strong }.Problem().ShouldNotBeNull();
        new DemoSeedOptions { Enabled = true, Password = "" }.Problem().ShouldNotBeNull();
        new DemoSeedOptions { Enabled = true, Password = "kisaa1" }.Problem().ShouldNotBeNull();
        new DemoSeedOptions { Enabled = true, Password = strong }.Problem().ShouldBeNull();
    }

    [Fact]
    public void Created_users_carry_the_directory_values()
    {
        var deniz = KampusDemoDirectory.Accounts.Single(a => a.Id == KampusDemoDirectory.Deniz);

        var user = KampusDemoDirectory.CreateUser(deniz, "hash");

        user.Id.ShouldBe(deniz.Id);
        user.Username.ShouldBe("demo.deniz");
        user.Email.ShouldBeNull();
        user.Role.ShouldBe(UserRole.Student);
        user.GradeLevel.ShouldBe(3);
        user.IsActive.ShouldBeTrue();
        user.PasswordHash.ShouldBe("hash");
    }
}
