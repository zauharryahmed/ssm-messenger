import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  EyeOff,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Radar,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  ChatRequest,
  FriendRequest,
  NearbyUserEntry,
  UserProfile,
} from '../types/chat';
import {
  acceptChatRequest,
  acceptFriendRequest,
  createOrOpenChat,
  fetchNearbyUsersWithinRadius,
  sendChatRequest,
  sendFriendRequest,
  updateMyNearbyLocation,
} from '../services/ssmService';
import { useTranslation } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';

interface NearbyUsersModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  incomingFriendRequests: FriendRequest[];
  outgoingFriendRequests: FriendRequest[];
  incomingChatRequests?: ChatRequest[];
  outgoingChatRequests?: ChatRequest[];
  onClose: () => void;
  onChatStarted: (chatId: string) => void;
}

function formatDistanceLabel(km: number): string {
  if (km < 0.1) return '< 100 m';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

function formatUpdatedAgo(
  ts: number | null | undefined,
  labels: {
    justNow: string;
    minutesAgo: string;
    hoursAgo: string;
  }
): string {
  if (!ts) return labels.justNow;
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return labels.justNow;
  if (diffMin < 60) return labels.minutesAgo.replace('{n}', String(diffMin));
  const diffHr = Math.floor(diffMin / 60);
  return labels.hoursAgo.replace('{n}', String(diffHr));
}

export const NearbyUsersModal: React.FC<NearbyUsersModalProps> = ({
  isOpen,
  currentUser,
  incomingFriendRequests,
  outgoingFriendRequests,
  incomingChatRequests = [],
  outgoingChatRequests = [],
  onClose,
  onChatStarted,
}) => {
  const { t } = useTranslation();
  const isHiddenByPrivacy = currentUser.lat == null || currentUser.lng == null;

  const [loading, setLoading] = useState(false);
  const [hidingLocation, setHidingLocation] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [myCoords, setMyCoords] = useState<{ lat: number; lng: number } | null>(
    currentUser.lat != null && currentUser.lng != null
      ? { lat: currentUser.lat, lng: currentUser.lng }
      : null
  );
  const [nearbyUsers, setNearbyUsers] = useState<NearbyUserEntry[]>([]);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [isVisibleOnRadar, setIsVisibleOnRadar] = useState<boolean>(!isHiddenByPrivacy);
  const [requestTarget, setRequestTarget] = useState<NearbyUserEntry | null>(null);
  const [requestNote, setRequestNote] = useState('');

  useEffect(() => {
    const hidden = currentUser.lat == null || currentUser.lng == null;
    setIsVisibleOnRadar(!hidden);
    if (hidden) {
      setMyCoords(null);
    } else if (typeof currentUser.lat === 'number' && typeof currentUser.lng === 'number') {
      setMyCoords({ lat: currentUser.lat, lng: currentUser.lng });
    }
  }, [currentUser.lat, currentUser.lng]);

  const scanNearby = useCallback(
    (publishOwnLocation = false) => {
      if (!navigator.geolocation) {
        setErrorMsg(t.errGeoUnsupported);
        return;
      }

      setLoading(true);
      setErrorMsg(null);

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const coords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setMyCoords(coords);

          const shouldBroadcastLocation =
            publishOwnLocation || !(currentUser.lat == null || currentUser.lng == null);

          try {
            if (shouldBroadcastLocation) {
              await updateMyNearbyLocation(currentUser.pin, coords);
              setIsVisibleOnRadar(true);
            } else {
              setIsVisibleOnRadar(false);
            }

            const list = await fetchNearbyUsersWithinRadius({
              currentUid: currentUser.uid,
              myLat: coords.lat,
              myLng: coords.lng,
              radiusKm: 25,
            });
            setNearbyUsers(list);
          } catch (err) {
            setErrorMsg(
              err instanceof Error ? err.message : 'Failed to load nearby users.'
            );
          } finally {
            setLoading(false);
          }
        },
        (geoErr) => {
          setLoading(false);
          if (geoErr.code === geoErr.PERMISSION_DENIED) {
            setErrorMsg(t.errLocationPermissionDenied);
          } else {
            setErrorMsg(t.errLocationUnavailable);
          }
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
      );
    },
    [currentUser.lat, currentUser.lng, currentUser.pin, currentUser.uid, t]
  );

  useEffect(() => {
    if (isOpen) {
      void scanNearby(false);
    }
  }, [isOpen, scanNearby]);

  const handleHideMyLocation = async () => {
    if (hidingLocation) return;
    setHidingLocation(true);
    setErrorMsg(null);
    try {
      await updateMyNearbyLocation(currentUser.pin, null);
      setIsVisibleOnRadar(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to hide location.'
      );
    } finally {
      setHidingLocation(false);
    }
  };

  const handleShowMyLocation = async () => {
    await scanNearby(true);
  };

  const handleOpenChatWithUser = async (target: NearbyUserEntry) => {
    if (busyUid) return;
    const isFriend = (currentUser.friends || []).some((f) => f.uid === target.uid);

    const incomingChatReq = incomingChatRequests.find(
      (r) => r.fromUid === target.uid && r.status === 'pending'
    );
    if (incomingChatReq) {
      setBusyUid(target.uid);
      setErrorMsg(null);
      try {
        const chatId = await acceptChatRequest(currentUser, incomingChatReq);
        onChatStarted(chatId);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to accept chat request.');
      } finally {
        setBusyUid(null);
      }
      return;
    }

    if (isFriend) {
      setBusyUid(target.uid);
      setErrorMsg(null);
      try {
        const chatId = await createOrOpenChat(currentUser, target);
        onChatStarted(chatId);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.errStartChatFailed);
      } finally {
        setBusyUid(null);
      }
      return;
    }

    const alreadySent = outgoingChatRequests.some(
      (r) => r.toUid === target.uid && r.status === 'pending'
    );
    if (alreadySent) {
      setErrorMsg('Chat request already sent. Waiting for approval.');
      return;
    }

    setRequestTarget(target);
    setRequestNote(`Hi ${target.displayName}, can we chat on SSM?`);
  };

  const handleConfirmSendChatRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget || busyUid) return;
    setBusyUid(requestTarget.uid);
    setErrorMsg(null);
    try {
      await sendChatRequest(currentUser, requestTarget, requestNote);
      setRequestTarget(null);
      setRequestNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send chat request.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleFriendAction = async (target: NearbyUserEntry) => {
    if (busyUid) return;
    setBusyUid(target.uid);
    setErrorMsg(null);
    try {
      const incomingReq = incomingFriendRequests.find(
        (r) => r.fromUid === target.uid && r.status === 'pending'
      );
      if (incomingReq) {
        await acceptFriendRequest(currentUser, incomingReq);
      } else {
        await sendFriendRequest(currentUser, {
          uid: target.uid,
          pin: target.pin,
          displayName: target.displayName,
          avatarColor: target.avatarColor,
          photoURL: target.photoURL ?? null,
          about: target.about || '',
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to process friend request.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  if (!isOpen) return null;

  const blockedSet = new Set(currentUser.blockedUsers || []);
  const visibleUsers = nearbyUsers.filter((u) => !blockedSet.has(u.uid));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Nearby Users 25 KM"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl border border-black/10 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="bg-[#008069] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Radar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold truncate">
                Nearby Users (25 KM)
              </h2>
              <p className="text-[11px] text-white/85 truncate">
                Find SSM users around you
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status & Controls Bar */}
        <div className="bg-[#F0F2F5] px-4 py-2.5 border-b border-[#E2E6E9] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-[#3B4A54] min-w-0">
            <Navigation className="w-3.5 h-3.5 text-[#008069] shrink-0" />
            {!isVisibleOnRadar ? (
              <span className="truncate">Location hidden from radar</span>
            ) : myCoords ? (
              <span className="truncate">
                Radar active ({myCoords.lat.toFixed(3)}, {myCoords.lng.toFixed(3)})
              </span>
            ) : (
              <span className="truncate">Detecting GPS location...</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isVisibleOnRadar ? (
              <button
                type="button"
                onClick={handleHideMyLocation}
                disabled={hidingLocation || loading}
                title="Hide my location from radar"
                className="px-2.5 py-1.5 rounded-lg border border-[#D1D7DB] bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-[#54656F] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleShowMyLocation()}
                disabled={hidingLocation || loading}
                title="Show my location on radar"
                className="px-2.5 py-1.5 rounded-lg border border-[#008069]/30 bg-white hover:bg-[#E7F6F2] text-[#008069] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Radar className="w-3.5 h-3.5" />
                <span>Show</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void scanNearby(false)}
              disabled={loading}
              className="px-2.5 py-1.5 rounded-lg bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Scan</span>
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 flex items-center gap-2 text-xs text-red-700 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5 ssm-scroll">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-8 h-8 text-[#008069] animate-spin mb-2.5" />
              <p className="text-sm font-semibold text-[#111B21]">
                Scanning users within 25 KM...
              </p>
              <p className="text-xs text-[#667781] mt-1">
                Fetching device GPS coordinates
              </p>
            </div>
          ) : visibleUsers.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#F0F2F5] text-[#008069] flex items-center justify-center mx-auto">
                <MapPin className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[#111B21]">
                No users found within 25 KM
              </p>
              <p className="text-xs text-[#667781] leading-relaxed">
                Other users will appear here after they open Nearby Users and enable their location.
              </p>
            </div>
          ) : (
            visibleUsers.map((user) => {
              const isFriend = (currentUser.friends || []).some(
                (f) => f.uid === user.uid
              );
              const isOutgoingPending = outgoingFriendRequests.some(
                (r) => r.toUid === user.uid && r.status === 'pending'
              );
              const isIncomingPending = incomingFriendRequests.some(
                (r) => r.fromUid === user.uid && r.status === 'pending'
              );
              const isBusy = busyUid === user.uid;

              return (
                <div
                  key={user.uid}
                  className="p-3 rounded-xl border border-[#E2E6E9] bg-[#F8F9FA] hover:bg-white transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={user.displayName}
                      color={user.avatarColor}
                      photoURL={user.photoURL ?? null}
                      size="md"
                      isOnline={user.isOnline}
                      showOnlineIndicator
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-bold text-[#111B21] truncate">
                          {user.displayName}
                        </h3>
                        <span className="px-1.5 py-0.5 rounded-md bg-[#D9FDD3] text-[#005C4B] text-[10px] font-bold shrink-0">
                          {formatDistanceLabel(user.distanceKm)}
                        </span>
                      </div>
                      <p className="text-xs text-[#54656F] truncate mt-0.5">
                        {user.about || t.defaultAbout}
                      </p>
                      <p className="text-[10px] text-[#8696A0] mt-0.5">
                        PIN hidden ·{' '}
                        {formatUpdatedAgo(user.locationUpdatedAt, {
                          justNow: t.justNow,
                          minutesAgo: t.minutesAgo,
                          hoursAgo: t.hoursAgo,
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isFriend ? (
                      <span
                        title="Already Friends"
                        className="w-9 h-9 rounded-xl bg-[#D9FDD3] text-[#005C4B] flex items-center justify-center"
                      >
                        <Check className="w-4 h-4" />
                      </span>
                    ) : isIncomingPending ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleFriendAction(user)}
                        title="Accept Friend Request"
                        className="px-2.5 h-9 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                    ) : isOutgoingPending ? (
                      <span
                        title="Request Sent"
                        className="w-9 h-9 rounded-xl bg-[#F0F2F5] text-[#667781] flex items-center justify-center"
                      >
                        <Clock className="w-4 h-4" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleFriendAction(user)}
                        title="Add Friend"
                        className="w-9 h-9 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#008069] flex items-center justify-center cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>
                    )}

                    {(() => {
                      const isOutgoingChatPending = outgoingChatRequests.some(
                        (r) => r.toUid === user.uid && r.status === 'pending'
                      );
                      const isIncomingChatPending = incomingChatRequests.some(
                        (r) => r.fromUid === user.uid && r.status === 'pending'
                      );

                      if (isOutgoingChatPending && !isFriend) {
                        return (
                          <span
                            title="Chat Request Sent"
                            className="px-2.5 h-9 rounded-xl bg-[#F0F2F5] text-[#667781] text-xs font-semibold flex items-center gap-1"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending</span>
                          </span>
                        );
                      }

                      return (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOpenChatWithUser(user)}
                          title={
                            isFriend
                              ? 'Open Chat'
                              : isIncomingChatPending
                                ? 'Accept Chat Request'
                                : 'Send Chat Request'
                          }
                          className="px-2.5 h-9 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>
                            {isFriend
                              ? 'Chat'
                              : isIncomingChatPending
                                ? 'Accept Chat'
                                : 'Req Chat'}
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Send Chat Request Modal */}
        {requestTarget && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Send Chat Request"
          >
            <div
              className="fixed inset-0 bg-black/55"
              onClick={() => !busyUid && setRequestTarget(null)}
            />
            <form
              onSubmit={handleConfirmSendChatRequest}
              className="relative z-10 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-black/10 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#111B21]">
                  Chat Request to {requestTarget.displayName}
                </h3>
                <button
                  type="button"
                  onClick={() => !busyUid && setRequestTarget(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#54656F] leading-relaxed">
                Since you are not friends yet, send a chat request first. The chat will open after{' '}
                <span className="font-semibold text-[#111B21]">{requestTarget.displayName}</span>{' '}
                accepts it.
              </p>
              <textarea
                rows={2}
                maxLength={180}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="Write a short greeting..."
                className="w-full px-3 py-2 rounded-xl border border-[#D1D7DB] text-xs text-[#111B21] focus:outline-none focus:ring-2 focus:ring-[#008069]/30"
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={Boolean(busyUid)}
                  onClick={() => setRequestTarget(null)}
                  className="px-3.5 py-2 rounded-xl border border-[#D1D7DB] text-xs font-semibold text-[#54656F] hover:bg-[#F0F2F5] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={Boolean(busyUid)}
                  className="px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  {busyUid ? t.processing : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};