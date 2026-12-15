import React, { useState } from 'react';
import { Check, KeyRound, Lock, Plus, Shield, Trash2 } from 'lucide-react';
import type { AppUser, SessionKey, UserRole } from '../types';
import { uid } from '../utils/format';
import { hashPassword } from '../utils/crypto';
import {
  PERMS,
  ROLE_LABELS,
  defaultPermsForRole,
  permSummary,
} from '../utils/permissions';
import { BottomSheet } from './BottomSheet';

interface Props {
  users: AppUser[];
  currentUserId: string;
  onSaveUsers: (nextUsers: AppUser[]) => Promise<boolean>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const UsersManagerView: React.FC<Props> = ({
  users,
  currentUserId,
  onSaveUsers,
  onNotify,
}) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('entry');
  const [session, setSession] = useState<SessionKey | 'both'>('morning');

  // Edit permissions modal
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('entry');
  const [editPerms, setEditPerms] = useState<Record<string, boolean>>({});

  // Reset password modal
  const [pwUserId, setPwUserId] = useState<string | null>(null);
  const [newPw, setNewPw] = useState('');

  // Delete confirm modal
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);

  const activeAdminsCount = () =>
    users.filter((u) => u.role === 'admin' && u.active !== false).length;

  const handleAdd = async () => {
    const cleanName = name.trim();
    const cleanUn = username.trim().toLowerCase();
    if (!cleanName || !cleanUn) {
      onNotify('أدخل الاسم واسم المستخدم', true);
      return;
    }
    if (/\s/.test(cleanUn)) {
      onNotify('اسم المستخدم يجب أن يكون بدون مسافات', true);
      return;
    }
    if (password.length < 4) {
      onNotify('كلمة المرور 4 أحرف على الأقل', true);
      return;
    }
    if (users.some((u) => u.username === cleanUn)) {
      onNotify('اسم المستخدم مستخدم بالفعل', true);
      return;
    }

    const salt = uid('s');
    const newUser: AppUser = {
      id: uid('u'),
      name: cleanName,
      username: cleanUn,
      role,
      salt,
      hash: hashPassword(password, salt),
      session: role === 'entry' ? session : undefined,
      active: true,
      perms: role === 'admin' ? {} : defaultPermsForRole(role, session),
    };

    const ok = await onSaveUsers([...users, newUser]);
    if (!ok) {
      onNotify('تعذر الحفظ — تحقق من الاتصال', true);
      return;
    }
    setName('');
    setUsername('');
    setPassword('');
    onNotify('تمت إضافة المستخدم وحفظه فى قاعدة البيانات');
  };

  const openEditModal = (u: AppUser) => {
    setEditUserId(u.id);
    setEditRole(u.role);
    setEditPerms({ ...(u.perms || {}) });
  };

  const handleEditRoleChange = (nextRole: UserRole) => {
    setEditRole(nextRole);
    if (nextRole === 'admin') {
      setEditPerms({});
    } else {
      setEditPerms(defaultPermsForRole(nextRole, 'morning'));
    }
  };

  const handleSavePermissions = async () => {
    if (!editUserId) return;
    const target = users.find((u) => u.id === editUserId);
    if (!target) return;

    if (target.role === 'admin' && editRole !== 'admin' && activeAdminsCount() <= 1) {
      onNotify('لا يمكن تغيير نوع آخر مدير فى النظام', true);
      return;
    }

    const nextUsers = users.map((u) =>
      u.id === editUserId
        ? {
            ...u,
            role: editRole,
            perms: editRole === 'admin' ? {} : { ...editPerms },
          }
        : u
    );

    const ok = await onSaveUsers(nextUsers);
    if (!ok) {
      onNotify('تعذر حفظ الصلاحيات', true);
      return;
    }
    setEditUserId(null);
    onNotify('تم حفظ الصلاحيات');
  };

  const handleSavePassword = async () => {
    if (!pwUserId) return;
    if (newPw.length < 4) {
      onNotify('كلمة المرور 4 أحرف على الأقل', true);
      return;
    }
    const salt = uid('s');
    const hash = hashPassword(newPw, salt);
    const nextUsers = users.map((u) =>
      u.id === pwUserId ? { ...u, salt, hash } : u
    );
    const ok = await onSaveUsers(nextUsers);
    if (!ok) {
      onNotify('تعذر تغيير كلمة المرور', true);
      return;
    }
    setPwUserId(null);
    setNewPw('');
    onNotify('تم تغيير كلمة المرور');
  };

  const handleToggleActive = async (u: AppUser) => {
    if (u.id === currentUserId) return;
    if (u.role === 'admin' && u.active !== false && activeAdminsCount() <= 1) {
      onNotify('لا يمكن إيقاف آخر مدير', true);
      return;
    }
    const nextUsers = users.map((x) =>
      x.id === u.id ? { ...x, active: x.active === false } : x
    );
    const ok = await onSaveUsers(nextUsers);
    if (!ok) {
      onNotify('تعذر تحديث حالة الحساب', true);
      return;
    }
    onNotify(u.active === false ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب');
  };

  const handleConfirmDelete = async () => {
    if (!deleteUserId) return;
    const target = users.find((u) => u.id === deleteUserId);
    if (!target || target.id === currentUserId) {
      setDeleteUserId(null);
      return;
    }
    if (target.role === 'admin' && target.active !== false && activeAdminsCount() <= 1) {
      onNotify('لا يمكن حذف آخر مدير', true);
      setDeleteUserId(null);
      return;
    }
    const ok = await onSaveUsers(users.filter((u) => u.id !== deleteUserId));
    setDeleteUserId(null);
    if (!ok) {
      onNotify('تعذر حذف المستخدم', true);
      return;
    }
    onNotify('تم حذف المستخدم');
  };

  const editingUser = users.find((u) => u.id === editUserId) || null;
  const pwUser = users.find((u) => u.id === pwUserId) || null;

  return (
    <div className="space-y-4">
      {/* Add User */}
      <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 space-y-3">
        <h2 className="text-sm font-bold text-[var(--c-title)]">إضافة مستخدم جديد</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="الاسم الكامل"
            className="min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)]"
          />
          <input
            type="text"
            dir="ltr"
            autoCapitalize="none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="اسم المستخدم (إنجليزى)"
            className="min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)] text-left"
          />
          <input
            type="text"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة المرور (4+)"
            className="min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)] text-left"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)]"
          >
            <option value="entry">مدخل بيانات</option>
            <option value="finance">مدير شئون مالية</option>
            <option value="admin">مدير</option>
          </select>
          {role === 'entry' && (
            <select
              value={session}
              onChange={(e) => setSession(e.target.value as SessionKey | 'both')}
              className="min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)]"
            >
              <option value="morning">الفترة الصباحية فقط</option>
              <option value="evening">الفترة المسائية فقط</option>
              <option value="both">الصباحية والمسائية</option>
            </select>
          )}
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة المستخدم</span>
        </button>
      </div>

      {/* Users list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {users.map((u) => {
          const isCurrent = u.id === currentUserId;
          const isActive = u.active !== false;
          return (
            <div
              key={u.id}
              className={`rounded-2xl border p-4 space-y-3 ${
                isCurrent
                  ? 'bg-[var(--c-elevated)] border-[var(--c-gold-solid)]/55'
                  : 'bg-[var(--c-panel)] border-[var(--c-border)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--c-title)] truncate">{u.name}</div>
                  <div className="text-xs text-[var(--c-muted)] mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span dir="ltr" className="font-semibold">
                      @{u.username}
                    </span>
                    <span>·</span>
                    <span>{ROLE_LABELS[u.role]}</span>
                    <span>·</span>
                    <span className={isActive ? 'text-[var(--c-ok)] font-bold' : 'text-[var(--c-danger)] font-bold'}>
                      {isActive ? 'نشط' : 'موقوف'}
                    </span>
                  </div>
                </div>
                {isCurrent && (
                  <span className="text-[11px] font-bold text-[var(--c-gold)] inline-flex items-center gap-1 shrink-0">
                    <Check className="w-3.5 h-3.5" />
                    الحالى
                  </span>
                )}
              </div>

              <div className="text-[11px] leading-relaxed text-[var(--c-text)] bg-[var(--c-elevated)] rounded-xl px-3 py-2 border border-[var(--c-border)]">
                {permSummary(u)}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openEditModal(u)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>الصلاحيات</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPwUserId(u.id);
                    setNewPw('');
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-xs font-bold text-[var(--c-text)]"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>كلمة المرور</span>
                </button>
                {!isCurrent && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u)}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-xs font-bold text-[var(--c-text)]"
                    >
                      {isActive ? 'إيقاف' : 'تفعيل'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteUserId(u.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--c-danger)] hover:bg-[var(--c-danger-soft)] mr-auto"
                      aria-label="حذف المستخدم"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Permissions Sheet */}
      <BottomSheet
        open={Boolean(editingUser)}
        title={editingUser ? `صلاحيات: ${editingUser.name}` : 'الصلاحيات'}
        onClose={() => setEditUserId(null)}
      >
        {editingUser && (
          <div className="space-y-4">
            <label className="block">
              <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">الدور</span>
              <select
                value={editRole}
                onChange={(e) => handleEditRoleChange(e.target.value as UserRole)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm font-bold text-[var(--c-title)]"
              >
                <option value="entry">مدخل بيانات</option>
                <option value="finance">مدير شئون مالية</option>
                <option value="admin">مدير</option>
              </select>
            </label>

            {editRole === 'admin' ? (
              <div className="rounded-xl bg-[var(--c-gold-soft)] border border-[var(--c-gold-solid)]/35 p-3 text-xs font-semibold text-[var(--c-gold)]">
                المدير يملك كافة الصلاحيات تلقائياً.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[48dvh] overflow-y-auto pr-0.5">
                {PERMS.map(([key, label]) => {
                  const checked = Boolean(editPerms[key]);
                  return (
                    <label
                      key={key}
                      className="flex items-center gap-2.5 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 py-2.5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setEditPerms((prev) => ({
                            ...prev,
                            [key]: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#1f7a6e]"
                      />
                      <span className="text-xs font-bold text-[var(--c-text)]">{label}</span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleSavePermissions}
                className="min-h-[46px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold"
              >
                حفظ الصلاحيات
              </button>
              <button
                type="button"
                onClick={() => setEditUserId(null)}
                className="min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Reset Password Sheet */}
      <BottomSheet
        open={Boolean(pwUser)}
        title={pwUser ? `كلمة مرور: ${pwUser.name}` : 'تغيير كلمة المرور'}
        onClose={() => setPwUserId(null)}
      >
        <div className="space-y-4">
          <label className="block">
            <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">
              كلمة المرور الجديدة (4 أحرف على الأقل)
            </span>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--c-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                dir="ltr"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] pr-9 pl-3 text-sm font-bold text-[var(--c-title)] text-left"
              />
            </div>
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleSavePassword}
              className="min-h-[46px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold"
            >
              تحديث
            </button>
            <button
              type="button"
              onClick={() => setPwUserId(null)}
              className="min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Delete Confirm Sheet */}
      <BottomSheet
        open={deleteUserId !== null}
        title="حذف المستخدم"
        onClose={() => setDeleteUserId(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--c-text)]">
            هل أنت متأكد من حذف هذا المستخدم نهائياً من قاعدة البيانات؟
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="min-h-[46px] rounded-xl bg-[#c63a2e] text-white text-sm font-bold"
            >
              حذف نهائى
            </button>
            <button
              type="button"
              onClick={() => setDeleteUserId(null)}
              className="min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
