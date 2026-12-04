using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Shared.Models;
using Shared.Seed;

namespace ClassroomService.Data;

/// <summary>
/// The YZ Kampüs demo classes (1-A, 3-A, 3-B), owned by the demo teacher, with their students enrolled.
/// Only adds what is missing; same IDs as <see cref="KampusDemoDirectory"/>.
/// </summary>
public static class ClassroomDemoSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var sp = scope.ServiceProvider;
        await SeedAsync(
            sp.GetRequiredService<ClassroomDbContext>(),
            sp.GetRequiredService<IOptions<DemoSeedOptions>>().Value,
            sp.GetRequiredService<ILoggerFactory>().CreateLogger(nameof(ClassroomDemoSeeder)));
    }

    public static async Task SeedAsync(ClassroomDbContext context, DemoSeedOptions options, ILogger logger)
    {
        ArgumentNullException.ThrowIfNull(context);
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(logger);

        if (options.Problem() is not null)
        {
            return; // AuthService logs why
        }

        var classroomIds = KampusDemoDirectory.Classrooms.Select(c => c.Id).ToList();
        var existing = await context.Classrooms.Where(c => classroomIds.Contains(c.Id)).Select(c => c.Id).ToListAsync();
        var enrolled = await context.Enrollments
            .Where(e => classroomIds.Contains(e.ClassroomId))
            .Select(e => new { e.ClassroomId, e.StudentId })
            .ToListAsync();

        int classes = 0, enrollments = 0;
        foreach (var demo in KampusDemoDirectory.Classrooms)
        {
            if (!existing.Contains(demo.Id))
            {
                context.Classrooms.Add(new Classroom
                {
                    Id = demo.Id,
                    Name = demo.Name,
                    Description = "YZ Kampüs demo sınıfı",
                    InstructorId = demo.InstructorId,
                    IsActive = true
                });
                classes++;
            }

            foreach (var studentId in demo.StudentIds.Where(s => !enrolled.Any(e => e.ClassroomId == demo.Id && e.StudentId == s)))
            {
                context.Enrollments.Add(new Enrollment { Id = Guid.NewGuid(), ClassroomId = demo.Id, StudentId = studentId, IsActive = true });
                enrollments++;
            }
        }

        await context.SaveChangesAsync();

        if (classes > 0 || enrollments > 0)
        {
            logger.LogInformation("Demo seed: {Classes} classrooms and {Enrollments} enrollments added.", classes, enrollments);
        }
    }
}
