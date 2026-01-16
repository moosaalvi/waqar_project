import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';

export const EditProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) setForm(user);
  }, [user]);

  if (!user) return null;

  const handleChange = (key: string, value: any) => setForm((s: any) => ({ ...s, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile(user.id, form);
      navigate(`/profile/${user.role}/${user.id}`);
    } catch (err) {
      // errors shown by context
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 animate-fade-in">
      <Card>
        <CardBody>
          <h2 className="text-xl font-semibold mb-4">Edit Profile</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Full name" value={form.name || ''} onChange={(e) => handleChange('name', e.target.value)} fullWidth />
            <Input label="Email" type="email" value={form.email || ''} onChange={(e) => handleChange('email', e.target.value)} fullWidth />
            <Input label="Bio" value={form.bio || ''} onChange={(e) => handleChange('bio', e.target.value)} fullWidth />
            {user.role === 'entrepreneur' && (
              <>
                <Input label="Startup Name" value={form.startupName || ''} onChange={(e) => handleChange('startupName', e.target.value)} fullWidth />
                <Input label="Pitch Summary" value={form.pitchSummary || ''} onChange={(e) => handleChange('pitchSummary', e.target.value)} fullWidth />
                <Input label="Industry" value={form.industry || ''} onChange={(e) => handleChange('industry', e.target.value)} fullWidth />
              </>
            )}

            <div className="flex space-x-2">
              <Button type="submit" isLoading={isSaving}>Save</Button>
              <Button variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};
