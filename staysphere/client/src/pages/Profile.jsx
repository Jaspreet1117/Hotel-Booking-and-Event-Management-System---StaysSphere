import { useState } from 'react';
import { User, Phone, Mail, Shield, KeyRound, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authAPI } from '../services/api';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (profileForm.name.trim().length < 2) {
      return showToast('Name must be at least 2 characters.', 'error');
    }
    setSavingProfile(true);
    try {
      const res = await authAPI.updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
      });
      updateUser(res.user);
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!pwdForm.currentPassword || !pwdForm.newPassword) {
      return showToast('Please fill in both password fields.', 'error');
    }
    if (pwdForm.newPassword.length < 6) {
      return showToast('New password must be at least 6 characters.', 'error');
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      return showToast('New passwords do not match.', 'error');
    }

    setSavingPwd(true);
    try {
      const res = await authAPI.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      if (res.token) localStorage.setItem('ss_token', res.token);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not change password.', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 flex items-center gap-4 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white text-xl font-bold flex items-center justify-center flex-shrink-0">
            {user?.initials || user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900 truncate">{user?.name}</h1>
            <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-0.5">
              <Mail className="h-3.5 w-3.5 text-gray-400" /> {user?.email}
            </p>
            <span
              className={`inline-flex items-center gap-1 mt-2 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                user?.role === 'admin'
                  ? 'bg-purple-50 text-purple-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <Shield className="h-3 w-3" /> {user?.role?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Account Details Form */}
        <form
          onSubmit={handleProfileSave}
          className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4"
        >
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <User className="h-4 w-4 text-emerald-600" /> Personal Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Full Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving…' : 'Save Changes'}
          </button>
        </form>

        {/* Change Password Form */}
        <form
          onSubmit={handlePasswordChange}
          className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4"
        >
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-600" /> Security & Password
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">New Password</label>
              <input
                type="password"
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPwd}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            {savingPwd ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
