import { type FormEvent, useEffect, useState } from 'react';
import { Check, LogIn, Scissors, Truck, User, UserPlus, X } from 'lucide-react';
import type {
  DeliveryPartnerProfile,
  FitPreference,
  RegisteredProfilesMap,
  RegisteredRoleProfile,
  RegistrationRole,
  TailorProfile,
} from '../types/tailergram';
import {
  formatOrderDateLabel,
  getRegisteredProfilesList,
  validateRoleRegistration,
} from '../utils/tailergramLogic';
import { BrandLogo } from './BrandLogo';

export type AuthModalMode = 'login' | 'register';

interface AuthRegistrationModalProps {
  isOpen: boolean;
  mode: AuthModalMode;
  initialRole: RegistrationRole;
  authUser: { uid: string; displayName: string | null; email: string | null } | null;
  authBusy: boolean;
  authError: string | null;
  profiles: RegisteredProfilesMap;
  activeRole: RegistrationRole | null;
  onClose: () => void;
  onChangeMode: (mode: AuthModalMode) => void;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onSubmitProfile: (profile: RegisteredRoleProfile) => Promise<void>;
  onSelectRegisteredProfile: (role: RegistrationRole) => void;
}

const ROLE_OPTIONS: {
  id: RegistrationRole;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'customer',
    label: 'Customer',
    subtitle: 'Book doorstep pickup & track stitches',
  },
  {
    id: 'delivery',
    label: 'Delivery Person',
    subtitle: 'Collect fabric & deliver ready outfits',
  },
  {
    id: 'tailor',
    label: 'Tailor',
    subtitle: 'Receive custom orders & grow your studio',
  },
];

function getRoleLabel(role: RegistrationRole): string {
  if (role === 'customer') return 'Customer';
  if (role === 'delivery') return 'Delivery Person';
  return 'Tailor';
}

export function AuthRegistrationModal({
  isOpen,
  mode,
  initialRole,
  authUser,
  authBusy,
  authError,
  profiles,
  activeRole,
  onClose,
  onChangeMode,
  onGoogleLogin,
  onGoogleLogout,
  onSubmitProfile,
  onSelectRegisteredProfile,
}: AuthRegistrationModalProps) {
  const [selectedRole, setSelectedRole] = useState<RegistrationRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Ghaziabad');

  // Customer fields
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [fitPreference, setFitPreference] = useState<FitPreference>('Tailored');

  // Delivery Person fields
  const [zone, setZone] = useState('');
  const [roleType, setRoleType] =
    useState<DeliveryPartnerProfile['roleType']>('Both Pickup & Delivery');
  const [vehicle, setVehicle] = useState('');

  // Tailor fields
  const [workMode, setWorkMode] = useState<TailorProfile['workMode']>('Home Studio');
  const [experienceYears, setExperienceYears] = useState('5');
  const [specialtiesText, setSpecialtiesText] = useState('Bespoke Shirts, Designer Blouses');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitBanner, setSubmitBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedRole(initialRole);
    setErrors({});
    setSubmitBanner(null);
  }, [isOpen, initialRole, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const existing = profiles[selectedRole];
    const fallbackName = existing?.fullName || authUser?.displayName || '';
    const fallbackEmail = existing?.email || authUser?.email || '';

    setFullName(fallbackName);
    setPhone(existing?.phone || '');
    setEmail(fallbackEmail);
    setCity(existing?.city || 'Ghaziabad');

    setAddress(existing?.address || '');
    setPincode(existing?.pincode || '');
    setFitPreference(existing?.fitPreference || 'Tailored');

    setZone(existing?.zone || '');
    setRoleType(existing?.roleType || 'Both Pickup & Delivery');
    setVehicle(existing?.vehicle || '');

    setWorkMode(existing?.workMode || 'Home Studio');
    setExperienceYears(
      existing?.experienceYears !== undefined ? String(existing.experienceYears) : '5'
    );
    setSpecialtiesText(
      existing?.specialties?.length
        ? existing.specialties.join(', ')
        : 'Bespoke Shirts, Designer Blouses'
    );
    setErrors({});
  }, [isOpen, selectedRole, profiles, authUser]);

  if (!isOpen) return null;

  const registeredList = getRegisteredProfilesList(profiles);
  const isUpdatingExisting = Boolean(profiles[selectedRole]);

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitBanner(null);

    const validation = validateRoleRegistration({
      role: selectedRole,
      fullName,
      phone,
      email,
      city,
      address,
      pincode,
      fitPreference,
      zone,
      roleType,
      vehicle,
      workMode,
      experienceYears,
      specialtiesText,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const profile: RegisteredRoleProfile = {
        role: selectedRole,
        fullName: fullName.trim().slice(0, 100),
        phone: phone.trim().slice(0, 20),
        email: email.trim().slice(0, 160),
        city: city.trim().slice(0, 80),
        registeredAt: formatOrderDateLabel(new Date()),
        ...(selectedRole === 'customer'
          ? {
              address: address.trim().slice(0, 260),
              pincode: pincode.trim().slice(0, 6),
              fitPreference,
            }
          : {}),
        ...(selectedRole === 'delivery'
          ? {
              zone: zone.trim().slice(0, 120),
              roleType,
              vehicle: vehicle.trim().slice(0, 120),
            }
          : {}),
        ...(selectedRole === 'tailor'
          ? {
              workMode,
              experienceYears: validation.parsedExperienceYears,
              specialties: validation.sanitizedSpecialties,
            }
          : {}),
      };

      await onSubmitProfile(profile);
      setSubmitBanner(
        `${getRoleLabel(selectedRole)} profile saved${
          authUser ? ' to your cloud account' : ''
        }. You can switch profiles anytime from the top Profiles dropdown.`
      );
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : 'Unable to save profile right now. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      data-testid="auth-registration-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171614]/50 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-[#E4E0D8] rounded-xl shadow-xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[#E4E0D8] bg-[#FAF9F7] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" iconOnly />
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] font-medium text-[#9A6B2F]">
                Tailergram Accounts
              </p>
              <h2
                id="auth-modal-title"
                className="font-editorial text-2xl font-medium text-[#171614] leading-tight"
              >
                {mode === 'login' ? 'Sign In to Tailergram' : 'Register Your Profile'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#5E5A52] hover:text-[#171614] hover:bg-[#F2F0EC] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-6 pt-4 border-b border-[#E4E0D8] flex items-center gap-6 bg-white shrink-0">
          <button
            type="button"
            data-testid="modal-tab-login"
            onClick={() => onChangeMode('login')}
            className={`pb-3 text-sm font-medium border-b-2 inline-flex items-center gap-2 transition-colors cursor-pointer ${
              mode === 'login'
                ? 'border-[#16423C] text-[#171614]'
                : 'border-transparent text-[#5E5A52] hover:text-[#171614]'
            }`}
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            Login
          </button>
          <button
            type="button"
            data-testid="modal-tab-register"
            onClick={() => onChangeMode('register')}
            className={`pb-3 text-sm font-medium border-b-2 inline-flex items-center gap-2 transition-colors cursor-pointer ${
              mode === 'register'
                ? 'border-[#16423C] text-[#171614]'
                : 'border-transparent text-[#5E5A52] hover:text-[#171614]'
            }`}
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Register Profile
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {authError && (
            <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
              {authError}
            </div>
          )}

          {mode === 'login' ? (
            <div className="space-y-6">
              {authUser ? (
                <div className="p-5 rounded-xl border border-[#E4E0D8] bg-[#FAF9F7] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#16423C]">Signed in with Google</p>
                      <p className="text-base font-semibold text-[#171614] mt-0.5">
                        {authUser.displayName || 'Tailergram Member'}
                      </p>
                      <p className="text-xs text-[#5E5A52]">{authUser.email}</p>
                    </div>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void onGoogleLogout()}
                      className="px-3.5 py-2 text-xs font-medium text-[#171614] bg-white border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-xl border border-[#E4E0D8] bg-[#FAF9F7] space-y-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#171614]">
                      Sign in with your Google account
                    </h3>
                    <p className="text-sm text-[#5E5A52] mt-1 leading-relaxed">
                      Access your saved Customer measurements, Delivery Partner routes, or Master
                      Tailor studio profile securely across devices.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-testid="google-signin-btn"
                      disabled={authBusy}
                      onClick={() => void onGoogleLogin()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      {authBusy ? 'Signing in...' : 'Continue with Google'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeMode('register')}
                      className="px-4 py-2.5 text-sm font-medium text-[#171614] bg-white border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors cursor-pointer"
                    >
                      New here? Register a Profile
                    </button>
                  </div>
                </div>
              )}

              {/* Registered Profiles Quick Access inside Login */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-[#171614]">
                    Your Registered Profiles ({registeredList.length} of 3)
                  </h3>
                  <button
                    type="button"
                    onClick={() => onChangeMode('register')}
                    className="text-xs font-medium text-[#16423C] hover:underline underline-offset-4 cursor-pointer"
                  >
                    + Register another role
                  </button>
                </div>

                {registeredList.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {registeredList.map((prof) => {
                      const isCurrent = activeRole === prof.role;
                      return (
                        <button
                          key={prof.role}
                          type="button"
                          onClick={() => {
                            onSelectRegisteredProfile(prof.role);
                            onClose();
                          }}
                          className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-[#16423C] bg-[#FAF9F7] ring-1 ring-[#16423C]'
                              : 'border-[#E4E0D8] bg-white hover:border-[#16423C]'
                          }`}
                        >
                          <p className="text-xs font-medium text-[#16423C]">
                            {getRoleLabel(prof.role)}
                          </p>
                          <p className="text-sm font-semibold text-[#171614] truncate mt-1">
                            {prof.fullName}
                          </p>
                          <p className="text-xs text-[#5E5A52] truncate mt-0.5">{prof.city}</p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#5E5A52] p-4 rounded-lg border border-dashed border-[#E4E0D8] bg-[#FAF9F7]">
                    No role profiles registered yet. Switch to the Register Profile tab to create a
                    Customer, Delivery Person, or Tailor profile.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-5" noValidate>
              {/* Cloud sync banner */}
              {!authUser ? (
                <div className="p-3.5 rounded-lg border border-[#E4E0D8] bg-[#FAF9F7] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#5E5A52]">
                    Want to save your profiles to your cloud account across devices?
                  </p>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void onGoogleLogin()}
                    className="text-xs font-medium text-[#16423C] underline underline-offset-4 hover:text-[#10322D] whitespace-nowrap cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-lg border border-[#E4E0D8] bg-[#FAF9F7] text-xs text-[#5E5A52] flex items-center justify-between gap-2">
                  <span>
                    Syncing directly to <strong className="text-[#171614]">{authUser.email}</strong>
                  </span>
                  <span className="text-[#16423C] font-medium">Cloud Connected</span>
                </div>
              )}

              {/* Role Selector */}
              <div>
                <p className="text-xs font-medium text-[#5E5A52] mb-2">
                  Choose the profile role you want to register
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {ROLE_OPTIONS.map((option) => {
                    const isSelected = selectedRole === option.id;
                    const alreadyRegistered = Boolean(profiles[option.id]);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        data-testid={`register-role-${option.id}`}
                        onClick={() => setSelectedRole(option.id)}
                        className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#16423C] bg-[#FAF9F7] ring-1 ring-[#16423C]'
                            : 'border-[#E4E0D8] bg-white hover:border-[#16423C]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#171614]">
                            {option.id === 'customer' && (
                              <User className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                            )}
                            {option.id === 'delivery' && (
                              <Truck className="w-4 h-4 text-[#9A6B2F]" aria-hidden="true" />
                            )}
                            {option.id === 'tailor' && (
                              <Scissors className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                            )}
                            {option.label}
                          </span>
                          {alreadyRegistered && (
                            <Check
                              className="w-4 h-4 text-[#16423C] shrink-0"
                              aria-label="Already registered"
                            />
                          )}
                        </div>
                        <p className="text-xs text-[#5E5A52] leading-snug">{option.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {submitBanner && (
                <div
                  data-testid="register-success-banner"
                  className="p-3.5 rounded-lg border border-[#16423C]/30 bg-[#FAF9F7] text-xs font-medium text-[#16423C]"
                >
                  {submitBanner}
                </div>
              )}

              {errors.form && (
                <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
                  {errors.form}
                </div>
              )}

              {/* Shared Contact Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    {selectedRole === 'tailor' ? 'Tailor / Studio Name' : 'Full Name'}
                  </label>
                  <input
                    id="reg-fullname"
                    data-testid="reg-input-fullname"
                    type="text"
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      selectedRole === 'tailor'
                        ? 'e.g., Master Arif Bespoke Studio'
                        : selectedRole === 'delivery'
                          ? 'e.g., Deepak Yadav'
                          : 'e.g., Ananya Sharma'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-red-700 mt-1">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    Mobile Number
                  </label>
                  <input
                    id="reg-phone"
                    data-testid="reg-input-phone"
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g., 9876543210"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                  />
                  {errors.phone && <p className="text-xs text-red-700 mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    data-testid="reg-input-email"
                    type="email"
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                  />
                  {errors.email && <p className="text-xs text-red-700 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label
                    htmlFor="reg-city"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    City
                  </label>
                  <input
                    id="reg-city"
                    data-testid="reg-input-city"
                    type="text"
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Ghaziabad"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                  />
                  {errors.city && <p className="text-xs text-red-700 mt-1">{errors.city}</p>}
                </div>
              </div>

              {/* Role-Specific Fields: Customer */}
              {selectedRole === 'customer' && (
                <div className="pt-4 border-t border-[#E4E0D8] space-y-4">
                  <p className="text-xs font-semibold text-[#16423C]">
                    Customer Doorstep Pickup Details
                  </p>
                  <div>
                    <label
                      htmlFor="reg-address"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Doorstep Pickup Address
                    </label>
                    <input
                      id="reg-address"
                      data-testid="reg-input-address"
                      type="text"
                      maxLength={260}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House / Flat no., Street, Landmark"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                    />
                    {errors.address && (
                      <p className="text-xs text-red-700 mt-1">{errors.address}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-pincode"
                        className="block text-xs font-medium text-[#171614] mb-1"
                      >
                        6-Digit Pincode
                      </label>
                      <input
                        id="reg-pincode"
                        data-testid="reg-input-pincode"
                        type="text"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        placeholder="e.g., 201009"
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md font-mono"
                      />
                      {errors.pincode && (
                        <p className="text-xs text-red-700 mt-1">{errors.pincode}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-fit"
                        className="block text-xs font-medium text-[#171614] mb-1"
                      >
                        Preferred Fit Style
                      </label>
                      <select
                        id="reg-fit"
                        data-testid="reg-select-fit"
                        value={fitPreference}
                        onChange={(e) => setFitPreference(e.target.value as FitPreference)}
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                      >
                        <option value="Tailored">Tailored</option>
                        <option value="Regular">Regular</option>
                        <option value="Relaxed">Relaxed</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Role-Specific Fields: Delivery Person */}
              {selectedRole === 'delivery' && (
                <div className="pt-4 border-t border-[#E4E0D8] space-y-4">
                  <p className="text-xs font-semibold text-[#9A6B2F]">
                    Delivery Partner Route &amp; Vehicle Information
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-zone"
                        className="block text-xs font-medium text-[#171614] mb-1"
                      >
                        Service Zone / Neighborhoods
                      </label>
                      <input
                        id="reg-zone"
                        data-testid="reg-input-zone"
                        type="text"
                        maxLength={120}
                        value={zone}
                        onChange={(e) => setZone(e.target.value)}
                        placeholder="e.g., Rahul Vihar-I & Indirapuram"
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                      />
                      {errors.zone && <p className="text-xs text-red-700 mt-1">{errors.zone}</p>}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-roletype"
                        className="block text-xs font-medium text-[#171614] mb-1"
                      >
                        Delivery Role
                      </label>
                      <select
                        id="reg-roletype"
                        data-testid="reg-select-roletype"
                        value={roleType}
                        onChange={(e) =>
                          setRoleType(e.target.value as DeliveryPartnerProfile['roleType'])
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                      >
                        <option value="Both Pickup & Delivery">Both Pickup &amp; Delivery</option>
                        <option value="Pickup Specialist">Pickup Specialist</option>
                        <option value="Delivery Specialist">Delivery Specialist</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-vehicle"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Vehicle Model &amp; Registration Number
                    </label>
                    <input
                      id="reg-vehicle"
                      data-testid="reg-input-vehicle"
                      type="text"
                      maxLength={120}
                      value={vehicle}
                      onChange={(e) => setVehicle(e.target.value)}
                      placeholder="e.g., Electric Scooter · UP14 MK 4421"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                    />
                    {errors.vehicle && (
                      <p className="text-xs text-red-700 mt-1">{errors.vehicle}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Role-Specific Fields: Tailor */}
              {selectedRole === 'tailor' && (
                <div className="pt-4 border-t border-[#E4E0D8] space-y-4">
                  <p className="text-xs font-semibold text-[#16423C]">
                    Master Tailor Experience &amp; Specialties
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-workmode"
                        className="block text-xs font-medium text-[#171614] mb-1"
                      >
                        Work Setup
                      </label>
                      <select
                        id="reg-workmode"
                        data-testid="reg-select-workmode"
                        value={workMode}
                        onChange={(e) =>
                          setWorkMode(e.target.value as TailorProfile['workMode'])
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                      >
                        <option value="Home Studio">Home Studio</option>
                        <option value="Workshop">Workshop</option>
                        <option value="Home & Workshop">Home &amp; Workshop</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-experience"
                        className="block text-xs font-medium text-[#171614] mb-1"
                      >
                        Years of Experience
                      </label>
                      <input
                        id="reg-experience"
                        data-testid="reg-input-experience"
                        type="number"
                        min={0}
                        max={70}
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md font-mono"
                      />
                      {errors.experienceYears && (
                        <p className="text-xs text-red-700 mt-1">{errors.experienceYears}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-specialties"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Stitching Specialties (comma-separated)
                    </label>
                    <input
                      id="reg-specialties"
                      data-testid="reg-input-specialties"
                      type="text"
                      maxLength={300}
                      value={specialtiesText}
                      onChange={(e) => setSpecialtiesText(e.target.value)}
                      placeholder="e.g., Bespoke Shirts, Bridal Blouses, Two-Piece Suits"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4E0D8] focus:border-[#16423C] focus:outline-none rounded-md"
                    />
                    {errors.specialtiesText && (
                      <p className="text-xs text-red-700 mt-1">{errors.specialtiesText}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-[#5E5A52] hover:text-[#171614] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  data-testid="reg-submit-btn"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  {submitting
                    ? 'Saving Profile...'
                    : isUpdatingExisting
                      ? `Update ${getRoleLabel(selectedRole)} Profile`
                      : `Register as ${getRoleLabel(selectedRole)}`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
