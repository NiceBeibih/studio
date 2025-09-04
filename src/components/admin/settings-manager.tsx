
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { dataManager } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

export default function SettingsManager() {
    const [settings, setSettings] = useState(dataManager.appSettings);
    const { toast } = useToast();

    // This effect ensures that if the settings object from dataManager is updated
    // elsewhere, the component re-renders to reflect the change.
    useEffect(() => {
        setSettings(dataManager.appSettings);
    }, [dataManager.appSettings]);

    const handleSettingChange = (key: keyof typeof settings, value: boolean) => {
        const newSettings = { ...settings, [key]: value };
        dataManager.updateAppSettings(newSettings);
        setSettings(newSettings); // Update local state to re-render
        toast({
            title: 'Setting Updated',
            description: 'The application settings have been changed.',
        });
    };

    return (
        <div className="grid gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Cashier Settings</CardTitle>
                    <CardDescription>
                        Manage settings related to the cashier workflow.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                            <Label htmlFor="disable-force-print" className="font-medium">
                                Disable Force Print on Payment
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                If enabled, the cashier will not see the "Print & Confirm" button, only "Confirm".
                            </p>
                        </div>
                        <Switch
                            id="disable-force-print"
                            checked={settings.disableForcePrint}
                            onCheckedChange={(checked) => handleSettingChange('disableForcePrint', checked)}
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
