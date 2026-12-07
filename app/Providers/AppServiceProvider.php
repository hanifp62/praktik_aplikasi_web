<?php

namespace App\Providers;

use App\Listeners\RecordScheduledTaskRun;
use App\Models\AuditLog;
use App\Models\Authority;
use App\Models\DataErrorReport;
use App\Models\DataSource;
use App\Models\ExpertCredential;
use App\Models\HikingGoal;
use App\Models\Mountain;
use App\Models\OfficialStatus;
use App\Models\PermitRequirement;
use App\Models\Trail;
use App\Models\TrailConditionReport;
use App\Models\TripPlan;
use App\Models\UsabilitySession;
use App\Models\VolcanoStatus;
use App\Policies\AuditLogPolicy;
use App\Policies\AuthorityPolicy;
use App\Policies\DataErrorReportPolicy;
use App\Policies\DataSourcePolicy;
use App\Policies\ExpertCredentialPolicy;
use App\Policies\HikingGoalPolicy;
use App\Policies\MountainPolicy;
use App\Policies\OfficialStatusPolicy;
use App\Policies\PermitRequirementPolicy;
use App\Policies\TrailConditionReportPolicy;
use App\Policies\TrailPolicy;
use App\Policies\TripPlanPolicy;
use App\Policies\UsabilitySessionPolicy;
use App\Policies\VolcanoStatusPolicy;
use App\Support\PenjagaDataContoh;
use App\Support\PenyiapPratinjauDemo;
use Illuminate\Console\Events\ScheduledTaskFailed;
use Illuminate\Console\Events\ScheduledTaskFinished;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Paling awal, sebelum apa pun memakai cache, antrean, surel, atau disk: aplikasi yang
        // menyajikan data contoh (DB_CONNECTION=demo) memutus saluran itu dari .env sendiri,
        // tanpa bergantung pada baris penyaji yang disalin operator (tinjauan akhir W1, I-3).
        $this->app->make(PenjagaDataContoh::class)->isolasiBilaMenyajikanDemo();

        // Pada deployment pratinjau (Vercel Preview) berbasis SQLite efemeral di /tmp/,
        // siapkan migrasi dan data contoh satu kali saat wadah dingin (6 lapis pagar).
        $this->app->make(PenyiapPratinjauDemo::class)->siapkanBilaPerlu();

        Model::preventLazyLoading(! $this->app->isProduction());

        // Laravel 13 ships no AuthServiceProvider, so policies are registered here.
        Gate::policy(TripPlan::class, TripPlanPolicy::class);
        Gate::policy(TrailConditionReport::class, TrailConditionReportPolicy::class);
        Gate::policy(HikingGoal::class, HikingGoalPolicy::class);
        Gate::policy(Mountain::class, MountainPolicy::class);
        Gate::policy(Trail::class, TrailPolicy::class);
        Gate::policy(DataSource::class, DataSourcePolicy::class);
        Gate::policy(OfficialStatus::class, OfficialStatusPolicy::class);
        Gate::policy(AuditLog::class, AuditLogPolicy::class);
        Gate::policy(PermitRequirement::class, PermitRequirementPolicy::class);
        Gate::policy(ExpertCredential::class, ExpertCredentialPolicy::class);
        Gate::policy(Authority::class, AuthorityPolicy::class);
        Gate::policy(DataErrorReport::class, DataErrorReportPolicy::class);
        Gate::policy(VolcanoStatus::class, VolcanoStatusPolicy::class);
        Gate::policy(UsabilitySession::class, UsabilitySessionPolicy::class);

        // Dipasang pada event scheduler, bukan di dalam tiap perintah: perintah yang
        // mencatat dirinya sendiri hanya mencatat perintah yang ingat melakukannya.
        Event::listen(ScheduledTaskFinished::class, [RecordScheduledTaskRun::class, 'handleFinished']);
        Event::listen(ScheduledTaskFailed::class, [RecordScheduledTaskRun::class, 'handleFailed']);

        // Di belakang proxy platform (Vercel) TLS diakhiri di tepi: tanpa proxy tepercaya setiap permintaan
        // terbaca http dan semua pengguna ber-IP sama, sehingga URL aset, cookie aman, dan batas laju per IP
        // salah. Nilainya dari config, yang ikut di-cache saat start, bukan env() pada tiap permintaan.
        if (filled($proxy = config('app.trusted_proxies'))) {
            TrustProxies::at($proxy);
        }

        // Produksi selalu dilayani lewat https. Skema URL dipaksa supaya aset tidak pernah termuat lewat http,
        // yang diblokir peramban dan membuat halaman kosong, walau proxy platform tidak meneruskan protokolnya.
        URL::forceHttps($this->app->isProduction() || str_starts_with((string) config('app.url'), 'https://'));
    }
}
