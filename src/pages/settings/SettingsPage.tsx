import React from 'react';
import { User, Lock, Bell, Globe, Palette, CreditCard } from 'lucide-react';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { useAuth } from '../../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { user, updateProfile, uploadAvatar, changePassword } = useAuth();
  const [activeTab, setActiveTab] = React.useState<'profile'|'security'|'notifications'|'language'|'appearance'|'billing'>('profile')

  // profile form state
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [location, setLocation] = React.useState('')
  const [bio, setBio] = React.useState('')
  const [language, setLanguage] = React.useState('en')
  const [theme, setTheme] = React.useState<'light'|'dark'|'system'>('system')
  const fileRef = React.useRef<HTMLInputElement | null>(null)
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null)

  // password state
  const [currentPassword, setCurrentPassword] = React.useState('')
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')

  React.useEffect(() => {
    if (!user) return
    setName(user.name || '')
    setEmail(user.email || '')
    setLocation((user as any).location || '')
    setBio(user.bio || '')
    setAvatarPreview(user.avatarUrl || null)
    setLanguage((user as any).language || 'en')
    setTheme((user as any).theme || 'system')
  }, [user])

  if (!user) return null;

  const onChooseFile = () => fileRef.current?.click()
  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    setAvatarPreview(URL.createObjectURL(f))
    try {
      await uploadAvatar(user.id, f)
    } catch (e) {
      console.error(e)
    }
  }

  const onSaveProfile = async () => {
    try {
      await updateProfile(user.id, { name, email, bio, location, language, theme })
    } catch (e) { console.error(e) }
  }

  const onChangePassword = async () => {
    if (!currentPassword || !newPassword) return
    if (newPassword !== confirmPassword) return alert('Passwords do not match')
    try {
      await changePassword(user.id, currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (e) { console.error(e) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">Manage your account preferences and settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings navigation */}
        <Card className="lg:col-span-1">
          <CardBody className="p-2">
            <nav className="space-y-1">
              <button onClick={() => setActiveTab('profile')} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md ${activeTab==='profile' ? 'text-primary-700 bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}>
                <User size={18} className="mr-3" />
                Profile
              </button>

              <button onClick={() => setActiveTab('security')} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md ${activeTab==='security' ? 'text-primary-700 bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}>
                <Lock size={18} className="mr-3" />
                Security
              </button>

              <button onClick={() => setActiveTab('notifications')} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md ${activeTab==='notifications' ? 'text-primary-700 bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}>
                <Bell size={18} className="mr-3" />
                Notifications
              </button>

              <button onClick={() => setActiveTab('language')} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md ${activeTab==='language' ? 'text-primary-700 bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}>
                <Globe size={18} className="mr-3" />
                Language
              </button>

              <button onClick={() => setActiveTab('appearance')} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md ${activeTab==='appearance' ? 'text-primary-700 bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}>
                <Palette size={18} className="mr-3" />
                Appearance
              </button>

              <button onClick={() => setActiveTab('billing')} className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md ${activeTab==='billing' ? 'text-primary-700 bg-primary-50' : 'text-gray-700 hover:bg-gray-50'}`}>
                <CreditCard size={18} className="mr-3" />
                Billing
              </button>
            </nav>
          </CardBody>
        </Card>

        {/* Main settings content */}
        <div className="lg:col-span-3 space-y-6">
          {activeTab === 'profile' && (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-medium text-gray-900">Profile Settings</h2>
              </CardHeader>
              <CardBody className="space-y-6">
                <div className="flex items-center gap-6">
                  <Avatar
                    src={avatarPreview || user.avatarUrl}
                    alt={user.name}
                    size="xl"
                  />

                  <div>
                    <input type="file" className="hidden" ref={fileRef} accept="image/*" onChange={onFileChange} />
                    <Button variant="outline" size="sm" onClick={onChooseFile}>
                      Change Photo
                    </Button>
                    <p className="mt-2 text-sm text-gray-500">
                      JPG, GIF or PNG. Max size of 800K
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />

                  <Input
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <Input
                    label="Role"
                    value={user.role}
                    disabled
                  />

                  <Input
                    label="Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bio
                  </label>
                  <textarea
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  ></textarea>
                </div>

                <div className="flex items-center gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
                    <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-md border-gray-300 py-2 px-3">
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Theme</label>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-2"><input type="radio" name="theme" checked={theme==='light'} onChange={() => setTheme('light')} /> <span className="text-sm">Light</span></label>
                      <label className="flex items-center gap-2"><input type="radio" name="theme" checked={theme==='dark'} onChange={() => setTheme('dark')} /> <span className="text-sm">Dark</span></label>
                      <label className="flex items-center gap-2"><input type="radio" name="theme" checked={theme==='system'} onChange={() => setTheme('system')} /> <span className="text-sm">System</span></label>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <Button variant="outline">Cancel</Button>
                  <Button onClick={onSaveProfile}>Save Changes</Button>
                </div>
              </CardBody>
            </Card>
          )}

          {activeTab === 'security' && (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-medium text-gray-900">Security Settings</h2>
              </CardHeader>
              <CardBody className="space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-4">Two-Factor Authentication</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">
                        Add an extra layer of security to your account
                      </p>
                      <Badge variant="error" className="mt-1">Not Enabled</Badge>
                    </div>
                    <Button variant="outline">Enable</Button>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-200">
                  <h3 className="text-sm font-medium text-gray-900 mb-4">Change Password</h3>
                  <div className="space-y-4">
                    <Input
                      label="Current Password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />

                    <Input
                      label="New Password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />

                    <Input
                      label="Confirm New Password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />

                    <div className="flex justify-end">
                      <Button onClick={onChangePassword}>Update Password</Button>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {activeTab === 'notifications' && (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-medium text-gray-900">Notifications</h2>
              </CardHeader>
              <CardBody>
                <p className="text-sm text-gray-600">Notification preferences can be configured here. (Toggle behavior will persist to profile preferences.)</p>
                {/* For brevity, keep this minimal — more toggles can be added and persisted through updateProfile */}
              </CardBody>
            </Card>
          )}

          {activeTab === 'language' && (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-medium text-gray-900">Language</h2>
              </CardHeader>
              <CardBody>
                <p className="text-sm text-gray-600">Choose your preferred language. Saving will update your profile preference.</p>
                <div className="mt-4">
                  <select value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-md border-gray-300 py-2 px-3">
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                  </select>
                  <div className="mt-4">
                    <Button onClick={onSaveProfile}>Save</Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {activeTab === 'appearance' && (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-medium text-gray-900">Appearance</h2>
              </CardHeader>
              <CardBody>
                <p className="text-sm text-gray-600">Pick light or dark theme for the app.</p>
                <div className="mt-4 flex items-center gap-4">
                  <label className="flex items-center gap-2"><input type="radio" name="theme2" checked={theme==='light'} onChange={() => setTheme('light')} /> <span className="text-sm">Light</span></label>
                  <label className="flex items-center gap-2"><input type="radio" name="theme2" checked={theme==='dark'} onChange={() => setTheme('dark')} /> <span className="text-sm">Dark</span></label>
                  <label className="flex items-center gap-2"><input type="radio" name="theme2" checked={theme==='system'} onChange={() => setTheme('system')} /> <span className="text-sm">System</span></label>
                </div>
                <div className="mt-4">
                  <Button onClick={onSaveProfile}>Save</Button>
                </div>
              </CardBody>
            </Card>
          )}

          {activeTab === 'billing' && (
            <Card>
              <CardHeader>
                <h2 className="text-lg font-medium text-gray-900">Billing</h2>
              </CardHeader>
              <CardBody>
                <p className="text-sm text-gray-600">Billing management is not yet implemented.</p>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};