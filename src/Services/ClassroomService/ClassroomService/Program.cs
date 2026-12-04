using ClassroomService.Configuration;
using ClassroomService.Data;
using ClassroomService.Hubs;
using ClassroomService.Services;
using Microsoft.EntityFrameworkCore;
using Shared.Authorization;
using Shared.Extensions;
using Shared.Seed;
using Shared.Subscription;

var builder = WebApplication.CreateBuilder(args);
builder.AddEduPlatformWebHost(options => options.IncludeRedisHealth = true);

builder.Services.AddDbContext<ClassroomDbContext>(options =>
    options.UseEduPlatformNpgsql(builder.Configuration.GetConnectionString("Postgres")));

builder.Services.AddEduPlatformSignalR(builder.Configuration, "ClassroomHub");
builder.Services.Configure<JitsiOptions>(builder.Configuration.GetSection(JitsiOptions.SectionName));
builder.Services.AddScoped<IClassroomManagementService, ClassroomManagementService>();
builder.Services.AddScoped<ISessionService, SessionService>();
builder.Services.AddScoped<IClassroomCommunityService, ClassroomCommunityService>();
builder.Services.AddSubscriptionGuard(builder.Configuration);
builder.Services.AddGuardianAccessClient(builder.Configuration);
builder.Services.Configure<DemoSeedOptions>(builder.Configuration.GetSection(DemoSeedOptions.SectionName));

var app = builder.Build();
app.UseEduPlatformPipeline(configure: pipeline => pipeline.UseSubscriptionQuotaExceptions());
app.MapHub<ClassroomHub>("/hubs/classroom");

app.ApplyMigrations<ClassroomDbContext>();
await ClassroomDemoSeeder.SeedAsync(app.Services);

app.Run();
