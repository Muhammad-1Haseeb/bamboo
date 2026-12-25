import React, { useEffect, useState } from 'react';
import { Users, Plus, Shield, UserCheck, UserX, Phone, Mail, X } from 'lucide-react';
import { getStaffProfiles, updateStaffProfile, inviteStaff } from '../../lib/api';
import { Profile, UserRole } from '../../types/database';
import { useAuth } from '../../context/AuthContext';

export const StaffManagement: React.FC = () => {
  const { role: currentUserRole } = useAuth();
  const [staffList, setStaffList] = useState<Profile[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<UserRole>('waiter');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const fetchStaff = async () => {
    try {
      const data = await getStaffProfiles();
      setStaffList(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleToggleActive = async (profile: Profile) => {
    try {
      await updateStaffProfile(profile.id, { is_active: !profile.is_active });
      await fetchStaff();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update staff member');
    }
  };

  const handleChangeRole = async (profileId: string, newRole: UserRole) => {
    try {
      await updateStaffProfile(profileId, { role: newRole });
      await fetchStaff();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to change role');
    }
  };

  const handleInvite = async () => {
    if (!newStaffName.trim()) {
      alert('Staff name is required.');
      return;
    }
    if (!newStaffEmail.trim()) {
      alert('Staff email is required.');
      return;
    }

    try {
      const created = await inviteStaff({
        full_name: newStaffName.trim(),
        role: newStaffRole,
        phone: newStaffPhone.trim() || undefined,
        email: newStaffEmail.trim(),
      });
      const pw = (created as any)?._tempPassword;
      if (pw) {
        setTempPassword(pw);
      } else {
        setIsInviteModalOpen(false);
      }
      setNewStaffName('');
      setNewStaffPhone('');
      await fetchStaff();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to invite staff');
    }
  };

  const roleBadges: Record<UserRole, { label: string; class: string }> = {
    admin: { label: 'Owner / Manager', class: 'bg-[#F3EBE0] text-[#6B4A32] border border-[#E8DCCB]' },
    waiter: { label: 'Dining Captain', class: 'bg-[#F5EDE4] text-[#B98A5E] border border-[#E8DCCB]' },
    kitchen: { label: 'Kitchen Chef', class: 'bg-[#FDF4DC] text-[#B88319] border border-[#D9A441]/30' },
    customer: { label: 'Customer', class: 'bg-stone-100 text-stone-600 border border-stone-200' },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold font-heading text-[#3B2A1E]">
            Restaurant Staff &amp; Roles
          </h2>
          <p className="text-xs text-[#7A6455] mt-0.5">
            Manage permissions across Owners, Waiters / Captains, and Kitchen Chefs.
          </p>
        </div>

        {currentUserRole === 'admin' && (
          <button
            onClick={() => { setTempPassword(null); setIsInviteModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px]"
          >
            <Plus className="w-4 h-4 text-[#FFFDF9]" />
            <span>Invite Staff Member</span>
          </button>
        )}
      </div>

      {/* Staff List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staffList.map((member) => (
          <div
            key={member.id}
            className={`bg-[#FFFDF9] rounded-2xl p-5 border shadow-warm space-y-4 flex flex-col justify-between transition ${
              member.is_active ? 'border-[#E8DCCB]' : 'border-[#E8DCCB] bg-[#FAF6F0]/60 opacity-60'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold font-heading text-[#3B2A1E]">
                    {member.full_name}
                  </h3>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium mt-1 ${
                      roleBadges[member.role].class
                    }`}
                  >
                    {roleBadges[member.role].label}
                  </span>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider ${
                    member.is_active
                      ? 'bg-[#EDF2E8] text-[#5E7242] border border-[#7A8B5C]/30'
                      : 'bg-[#F9EBE6] text-[#C2674A] border border-[#C2674A]/30'
                  }`}
                >
                  {member.is_active ? 'Active' : 'Deactivated'}
                </span>
              </div>

              {member.phone && (
                <div className="flex items-center gap-2 text-xs text-[#7A6455]">
                  <Phone className="w-3.5 h-3.5 text-[#A8947F]" />
                  <span className="tabular-nums">{member.phone}</span>
                </div>
              )}

              {/* Role selector */}
              {currentUserRole === 'admin' && (
                <div className="pt-1">
                  <label className="text-[10px] font-medium uppercase tracking-wider text-[#A8947F] block mb-1">
                    Assign Role
                  </label>
                  <select
                    value={member.role}
                    onChange={(e) => handleChangeRole(member.id, e.target.value as UserRole)}
                    className="w-full p-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  >
                    <option value="admin">Owner / Manager (Full Access)</option>
                    <option value="waiter">Waiter / Captain (Orders &amp; Huts)</option>
                    <option value="kitchen">Kitchen (Cooking &amp; Ready)</option>
                  </select>
                </div>
              )}
            </div>

            {/* Toggle Deactivate / Activate */}
            {currentUserRole === 'admin' && (
              <div className="pt-3 border-t border-[#E8DCCB] flex items-center justify-between">
                <span className="text-[11px] text-[#A8947F] tabular-nums">
                  ID: {member.id.substring(0, 8)}...
                </span>
                <button
                  onClick={() => handleToggleActive(member)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full transition min-h-[32px] ${
                    member.is_active
                      ? 'text-[#C2674A] bg-[#F9EBE6] hover:bg-[#F2D7CD]'
                      : 'text-[#7A8B5C] bg-[#EDF2E8] hover:bg-[#DCE6D3]'
                  }`}
                >
                  {member.is_active ? 'Deactivate' : 'Reactivate'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Invite Modal */}
      {isInviteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCB]">
              <h3 className="text-base font-semibold font-heading text-[#3B2A1E]">
                Invite Staff Member
              </h3>
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {tempPassword ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-[#EDF2E8] border border-[#7A8B5C]/30 text-[#3B2A1E] space-y-1">
                  <p className="font-semibold">Staff account created</p>
                  <p className="text-[11px] text-[#7A6455]">Share these sign-in details with the staff member:</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB] space-y-1 font-body">
                  <p><span className="text-[#7A6455]">Email:</span> <span className="font-semibold">{newStaffEmail || '(see created card)'}</span></p>
                  <p><span className="text-[#7A6455]">Temporary password:</span> <span className="font-semibold select-all">{tempPassword}</span></p>
                </div>
                <p className="text-[11px] text-[#7A6455]">Ask them to change the password after first sign-in, or sign in for them and update it.</p>
                <button
                  onClick={() => {
                    setTempPassword(null);
                    setIsInviteModalOpen(false);
                  }}
                  className="w-full py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium min-h-[40px] transition"
                >
                  Done
                </button>
              </div>
            ) : (
            <>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Full Name</label>
                <input
                  type="text"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g. Asad Ullah"
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                />
              </div>

              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Email Address</label>
                <input
                  type="email"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="staff@bamboobites.pk"
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                />
              </div>

              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Role</label>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as UserRole)}
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                >
                  <option value="waiter">Waiter / Captain</option>
                  <option value="kitchen">Kitchen Chef</option>
                  <option value="admin">Owner / Admin</option>
                </select>
              </div>

              <div>
                <label className="font-medium text-[#7A6455] block mb-1">Mobile Phone (Optional)</label>
                <input
                  type="tel"
                  value={newStaffPhone}
                  onChange={(e) => setNewStaffPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="flex-1 py-2.5 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] text-xs font-medium min-h-[40px] transition"
              >
                Cancel
              </button>
              <button
                onClick={handleInvite}
                className="flex-1 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm min-h-[40px] transition"
              >
                Create Staff Account
              </button>
            </div>
            </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
