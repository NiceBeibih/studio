
import SettingsManager from '@/components/admin/settings-manager';

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Settings</h1>
        <p className="text-muted-foreground">Manage general application settings.</p>
      </div>
      <SettingsManager />
    </div>
  );
}
