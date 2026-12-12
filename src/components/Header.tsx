import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Scissors,
  Truck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AppView,
  RegisteredProfilesMap,
  RegistrationRole,
} from '../types/tailergram';
import { getRegisteredProfilesList } from '../utils/tailergramLogic';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onStartBooking: () => void;
  authUser: { uid: string; displayName: string | null; email: string | null } | null;
  profiles: RegisteredProfilesMap;
  activeRole: RegistrationRole | null;
  onOpenLogin: () => void;
  onOpenRegister: (role?: RegistrationRole) => void;
  onSelectProfile: (role: RegistrationRole) => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'Services' },
  { id: 'track', label: 'Track Order' },
  { id: 'portals', label: 'Portals' },
  { id: 'blueprint', label: 'Launch Plan' },
];

const ALL_ROLES: { id: RegistrationRole; label: string }[] = [
  { id: 'customer', label: 'Customer' },
  { id: 'delivery', label: 'Delivery Person' },
  { id: 'tailor', label: 'Tailor' },
];

function getRoleDisplayLabel(role: RegistrationRole): string {
  if (role === 'customer') return 'Customer';
  if (role === 'delivery') return 'Delivery Person';
  return 'Tailor';
}

export function Header({
  activeView,
  onNavigate,
  onStartBooking,
  authUser,
  profiles,
  activeRole,
  onOpenLogin,
  onOpenRegister,
  onSelectProfile,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const registeredList = getRegisteredProfilesList(profiles);
  const unregisteredRoles = ALL_ROLES.filter((r) => !profiles[r.id]);
  const activeProfile = activeRole ? profiles[activeRole] : registeredList[0] ?? null;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  const renderRoleIcon = (role: RegistrationRole) => {
    if (role === 'customer') {
      return <User className="w-3.5 h-3.5 text-[#16423C] shrink-0" aria-hidden="true" />;
    }
    if (role === 'delivery') {
      return <Truck className="w-3.5 h-3.5 text-[#9A6B2F] shrink-0" aria-hidden="true" />;
    }
    return <Scissors className="w-3.5 h-3.5 text-[#16423C] shrink-0" aria-hidden="true" />;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F7]/92 backdrop-blur-md border-b border-[#E4E0D8] shadow-[0_1px_0_rgba(23,22,20,0.03)] no-print">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-4">
        {/* Zone 1: Brand Crest & Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
        >
          <BrandLogo size="sm" />
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#5E5A52]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[#16423C] text-[#171614]'
                    : 'border-transparent hover:text-[#171614] hover:border-[#E4E0D8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Registered Profiles Scroll-Down Button + Login + Register + Book Pickup */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Scroll-down Profiles Dropdown Button */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              data-testid="profiles-dropdown-btn"
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-[#171614] bg-white border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeProfile ? (
                <>
                  {renderRoleIcon(activeProfile.role)}
                  <span className="max-w-[115px] truncate">
                    {getRoleDisplayLabel(activeProfile.role)}
                  </span>
                </>
              ) : (
                <span>Profiles</span>
              )}
              <span className="font-mono text-[11px] text-[#5E5A52] tabular-nums">
                ({registeredList.length})
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#5E5A52] transition-transform ${
                  profileMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                data-testid="profiles-dropdown-menu"
                className="fixed inset-x-4 top-[70px] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80 bg-white border border-[#E4E0D8] rounded-xl shadow-lg overflow-hidden z-50"
              >
                <div className="px-4 py-3 bg-[#FAF9F7] border-b border-[#E4E0D8]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#171614]">Registered Profiles</p>
                    <span className="font-mono text-[11px] text-[#5E5A52] tabular-nums">
                      {registeredList.length}/3 roles
                    </span>
                  </div>
                  <p className="text-xs text-[#5E5A52] truncate mt-0.5">
                    {authUser?.email
                      ? `Signed in as ${authUser.email}`
                      : 'Sign in with Google to cloud-sync your profiles'}
                  </p>
                </div>

                {/* Scrollable Registered Profiles List */}
                <div className="max-h-[420px] overflow-y-auto divide-y divide-[#E4E0D8]">
                  <div className="p-2.5 space-y-1.5">
                    <p className="px-2 pt-1 text-[11px] font-medium text-[#5E5A52]">
                      Your Active &amp; Registered Roles
                    </p>
                    {registeredList.length > 0 ? (
                      registeredList.map((profile) => {
                        const isSelected = activeProfile?.role === profile.role;
                        const detailLine =
                          profile.role === 'customer'
                            ? `${profile.city}${profile.pincode ? ` · ${profile.pincode}` : ''}`
                            : profile.role === 'delivery'
                              ? `${profile.zone || profile.city} · ${profile.roleType || 'Delivery'}`
                              : `${profile.workMode || 'Studio'} · ${profile.experienceYears ?? 0} yrs exp`;

                        return (
                          <div
                            key={profile.role}
                            data-testid={`dropdown-profile-${profile.role}`}
                            className={`rounded-lg border transition-colors ${
                              isSelected
                                ? 'border-[#16423C] bg-[#FAF9F7]'
                                : 'border-[#E4E0D8] bg-white hover:border-[#16423C]/50'
                            }`}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                onSelectProfile(profile.role);
                                setProfileMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-2.5 flex items-start justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {renderRoleIcon(profile.role)}
                                  <span className="text-xs font-semibold text-[#16423C]">
                                    {getRoleDisplayLabel(profile.role)}
                                  </span>
                                </div>
                                <p className="text-sm font-medium text-[#171614] truncate mt-0.5">
                                  {profile.fullName}
                                </p>
                                <p className="text-xs text-[#5E5A52] truncate">{detailLine}</p>
                              </div>
                              {isSelected && (
                                <Check
                                  className="w-4 h-4 text-[#16423C] shrink-0 mt-0.5"
                                  aria-label="Selected profile"
                                />
                              )}
                            </button>
                            <div className="px-3 pb-2 flex items-center justify-between text-[11px] border-t border-[#E4E0D8]/60 pt-1.5">
                              <span className="text-[#5E5A52] truncate">{profile.phone}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setProfileMenuOpen(false);
                                  onOpenRegister(profile.role);
                                }}
                                className="font-medium text-[#16423C] hover:underline underline-offset-2 cursor-pointer shrink-0"
                              >
                                Edit details
                              </button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="px-3 py-4 text-center rounded-lg border border-dashed border-[#E4E0D8] bg-[#FAF9F7]">
                        <p className="text-xs font-medium text-[#171614]">
                          No profiles registered yet
                        </p>
                        <p className="text-[11px] text-[#5E5A52] mt-1">
                          Register as a Customer, Delivery Person, or Tailor below.
                        </p>
                      </div>
                    )}
                  </div>

                  {unregisteredRoles.length > 0 && (
                    <div className="p-2.5 space-y-1">
                      <p className="px-2 pt-1 text-[11px] font-medium text-[#5E5A52]">
                        Register Additional Role
                      </p>
                      {unregisteredRoles.map((roleOpt) => (
                        <button
                          key={roleOpt.id}
                          type="button"
                          role="menuitem"
                          data-testid={`dropdown-add-${roleOpt.id}`}
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onOpenRegister(roleOpt.id);
                          }}
                          className="w-full px-2.5 py-2 rounded-md text-left text-xs font-medium text-[#171614] hover:bg-[#FAF9F7] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            {renderRoleIcon(roleOpt.id)}
                            Register as {roleOpt.label}
                          </span>
                          <Plus className="w-3.5 h-3.5 text-[#5E5A52]" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="px-3 py-2.5 bg-[#FAF9F7] border-t border-[#E4E0D8] flex items-center justify-between gap-2">
                  {authUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onSignOut();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E5A52] hover:text-[#171614] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      Sign Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onOpenLogin();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16423C] hover:underline underline-offset-2 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                      Login with Google
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenRegister();
                    }}
                    className="text-xs font-medium text-[#16423C] hover:underline underline-offset-2 cursor-pointer"
                  >
                    Manage Profiles
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Login Button (Desktop) */}
          <button
            type="button"
            data-testid="header-login-btn"
            onClick={() => {
              setMobileMenuOpen(false);
              setProfileMenuOpen(false);
              onOpenLogin();
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-[#171614] hover:text-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authUser ? 'Account' : 'Login'}
          </button>

          {/* Register Button (Desktop) */}
          <button
            type="button"
            data-testid="header-register-btn"
            onClick={() => {
              setMobileMenuOpen(false);
              setProfileMenuOpen(false);
              onOpenRegister();
            }}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#16423C] bg-white border border-[#16423C] hover:bg-[#FAF9F7] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Register
          </button>

          {/* Book Pickup Primary CTA */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setProfileMenuOpen(false);
              onStartBooking();
            }}
            className="hidden sm:inline-flex px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md shadow-xs hover:shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Pickup
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => {
              setProfileMenuOpen(false);
              setMobileMenuOpen((prev) => !prev);
            }}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 text-[#171614] hover:bg-[#F2F0EC] rounded-md transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#E4E0D8] bg-[#FAF9F7] px-6 py-4 space-y-4"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#16423C] text-white'
                      : 'text-[#171614] hover:bg-[#F2F0EC]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#E4E0D8] space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium text-[#171614] bg-white border border-[#E4E0D8] rounded-md cursor-pointer"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                {authUser ? 'Account' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenRegister();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium text-[#16423C] bg-white border border-[#16423C] rounded-md cursor-pointer"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                Register
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onStartBooking();
              }}
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
            >
              Book Doorstep Pickup
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
