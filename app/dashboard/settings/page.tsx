'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, Shield, Bell, KeySquare } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
    const [activeTab, setActiveTab] = useState('general');

    const handleSave = () => {
        toast.success('Settings saved successfully');
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div>
                <h2 className="text-2xl font-bold tracking-tight mb-1 flex items-center">
                    <Settings className="mr-2 h-6 w-6 text-primary" />
                    System Settings
                </h2>
                <p className="text-muted-foreground mt-1">
                    Manage your account preferences and system configurations.
                </p>
            </div>

            <div className="flex flex-col md:flex-row gap-6">
                {/* Navigation Sidebar */}
                <aside className="md:w-64 flex-shrink-0">
                    <nav className="flex flex-col space-y-1">
                        <button
                            onClick={() => setActiveTab('general')}
                            className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'general'
                                    ? 'bg-secondary text-secondary-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                        >
                            <Settings className="h-4 w-4" />
                            <span>General</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('security')}
                            className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'security'
                                    ? 'bg-secondary text-secondary-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                        >
                            <Shield className="h-4 w-4" />
                            <span>Security</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('notifications')}
                            className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'notifications'
                                    ? 'bg-secondary text-secondary-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                        >
                            <Bell className="h-4 w-4" />
                            <span>Notifications</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('api-keys')}
                            className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'api-keys'
                                    ? 'bg-secondary text-secondary-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                        >
                            <KeySquare className="h-4 w-4" />
                            <span>API Keys</span>
                        </button>
                    </nav>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1">
                    {activeTab === 'general' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>General Settings</CardTitle>
                                <CardDescription>
                                    Manage basic settings and preferences for the application.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="appName">System Display Name</Label>
                                    <Input id="appName" defaultValue="SCMS Frontend" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="contactEmail">Support Email Address</Label>
                                    <Input id="contactEmail" type="email" defaultValue="admin@example.com" />
                                </div>
                                <div className="pt-4">
                                    <Button onClick={handleSave}>Save Changes</Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {activeTab === 'security' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Security Preferences</CardTitle>
                                <CardDescription>
                                    Configure authentication and session security policies.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                                    <Input id="sessionTimeout" type="number" defaultValue={60} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="passwordExpiry">Password Expiry (days)</Label>
                                    <Input id="passwordExpiry" type="number" defaultValue={90} />
                                </div>
                                <div className="pt-4">
                                    <Button onClick={handleSave}>Update Security</Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {activeTab === 'notifications' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Notifications</CardTitle>
                                <CardDescription>
                                    Configure how and when alerts are sent.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-4">
                                    <div className="flex items-center space-x-3">
                                        <input type="checkbox" id="email-alerts" className="h-4 w-4 rounded border-primary" defaultChecked />
                                        <div className="space-y-1 leading-none">
                                            <Label htmlFor="email-alerts">Email Alerts</Label>
                                            <p className="text-sm text-muted-foreground">Receive daily summaries via email.</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        <input type="checkbox" id="system-alerts" className="h-4 w-4 rounded border-primary" defaultChecked />
                                        <div className="space-y-1 leading-none">
                                            <Label htmlFor="system-alerts">In-App Notifications</Label>
                                            <p className="text-sm text-muted-foreground">Show top-bar alerts for critical events.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="pt-4">
                                    <Button onClick={handleSave}>Save Preferences</Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {activeTab === 'api-keys' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>API Access Configuration</CardTitle>
                                <CardDescription>
                                    Manage external tokens securely allowing system integration.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="p-4 border border-dashed rounded-md bg-muted/20 text-center space-y-2">
                                    <KeySquare className="mx-auto h-8 w-8 text-muted-foreground" />
                                    <p className="text-sm text-muted-foreground">No active API keys found.</p>
                                    <Button variant="outline" size="sm" className="mt-2">Generate New Token</Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </main>
            </div>
        </div>
    );
}
