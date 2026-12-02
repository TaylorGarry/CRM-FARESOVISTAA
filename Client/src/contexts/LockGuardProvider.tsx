import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  useLocation,
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import { useBookingLock } from '../Components/Bookings/BookingLockContext';
import BookingLockModal from '../Components/Bookings/BookingLockModal';

// Check whether the employee is on the exact booking
// that is currently locked.
const isLockedBookingRoute = (
  path: string,
  lockedPath: string | null
): boolean => {
  return !!lockedPath && path === lockedPath;
};

const LockGuardProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {

  const {
    lock,
    loading,
    clearLock,
    refresh,
  } = useBookingLock();

  const navigate = useNavigate();
  const location = useLocation();

  const [modalOpen, setModalOpen] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  const lockedPath = lock ? `/bookings/view/${lock.booking_id}` : null;

  // Current route including query parameters and hash.
  const currentTarget =
    `${location.pathname}${location.search}${location.hash}`;

  // --------------------------------------------------
  // OPEN REMARK MODAL AND REDIRECT TO LOCKED BOOKING
  // --------------------------------------------------

  const openRemarkGate = useCallback(
    (targetPath: string) => {

      if (!lock || !lockedPath) return;

      setPendingPath((current) => current || targetPath);
      setModalOpen(true);

      // Return employee to the booking they must complete.
      if (location.pathname !== lockedPath) {
        navigate(lockedPath, { replace: true });
      }

      toast.error(
        `You have an open booking (${lock.pnr}). Add a remark to continue.`,
        { id: 'lock-guard-toast' }
      );
    },
    [lock, lockedPath, location.pathname, navigate]
  );


  // --------------------------------------------------
  // 1. GLOBAL CRM NAVIGATION GUARD
  // --------------------------------------------------

  useEffect(() => {
    if (loading || !lock || !lockedPath) return;

    // Allow only the exact booking currently locked.
    if (
      isLockedBookingRoute(
        location.pathname,
        lockedPath
      )
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      openRemarkGate(currentTarget);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };

  }, [
    loading,
    lock,
    lockedPath,
    location.pathname,
    currentTarget,
    openRemarkGate,
  ]);


  // --------------------------------------------------
  // 2. BROWSER TAB SWITCHING DETECTION
  // --------------------------------------------------

  useEffect(() => {

    if (!lock) return;

    let switchedAway = false;

    const handleVisibilityChange = () => {

      if (document.visibilityState === 'hidden') {
        switchedAway = true;
        return;
      }

      if (
        document.visibilityState === 'visible' &&
        switchedAway
      ) {

        switchedAway = false;

        // Recheck whether the booking lock still exists.
        refresh()
          .then(() => {
            // If the lock still exists, the modal will appear.
            // If the backend reports no lock, the modal
            // will not render because lock becomes null.
            setModalOpen(true);
          })
          .catch((error) => {
            console.error(
              'Failed to refresh booking lock:',
              error
            );
          });
      }
    };

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );
    };

  }, [lock, refresh]);


  // --------------------------------------------------
  // 3. PREVENT ACCIDENTAL PAGE REFRESH / CLOSE
  // --------------------------------------------------

  useEffect(() => {

    if (!lock) return;

    const handler = (e: BeforeUnloadEvent) => {

      e.preventDefault();
      e.returnValue = '';

      return '';
    };

    window.addEventListener(
      'beforeunload',
      handler
    );

    return () => {
      window.removeEventListener(
        'beforeunload',
        handler
      );
    };

  }, [lock]);


  // --------------------------------------------------
  // 4. KEEP LATEST LOCK AVAILABLE FOR POPSTATE
  // --------------------------------------------------

  const lockRef = useRef(lock);

  useEffect(() => {
    lockRef.current = lock;
  }, [lock]);


  // --------------------------------------------------
  // 5. BROWSER BACK / FORWARD NAVIGATION GUARD
  // --------------------------------------------------

  useEffect(() => {

    const onPopState = () => {

      const current = lockRef.current;

      if (!current) return;

      const currentPath = window.location.pathname;

      const target =  `/bookings/view/${current.booking_id}`;
      // Allow only the exact locked booking.
      if (currentPath === target) return;

      const attemptedPath =
        `${currentPath}${window.location.search}${window.location.hash}`;

      // Redirect back to the locked booking.
      navigate(target, { replace: true });

      setPendingPath(
        (currentPending) =>
          currentPending || attemptedPath
      );

      setModalOpen(true);

      toast.error(
        `You have an open booking (${current.pnr}). Add a remark to continue.`,
        { id: 'lock-guard-toast' }
      );
    };

    window.addEventListener(
      'popstate',
      onPopState
    );

    return () => {
      window.removeEventListener(
        'popstate',
        onPopState
      );
    };

  }, [navigate]);


  // --------------------------------------------------
  // 6. REMARK SUCCESS HANDLER
  // --------------------------------------------------

  const handleRemarkSaved = async () => {

    // Close the modal.
    setModalOpen(false);

    // Clear the locally stored lock.
    clearLock();

    // Refresh lock state from backend.
    await refresh();

    // Retrieve the page employee originally wanted.
    const next = pendingPath;

    setPendingPath(null);

    // Continue navigation after successful remark.
    if (next) {
      navigate(next, { replace: true });
    }
  };


  // --------------------------------------------------
  // 7. RENDER APPLICATION AND REMARK MODAL
  // --------------------------------------------------

  return (
    <>
      {children}

      {modalOpen && lock && (
        <BookingLockModal
          bookingId={lock.booking_id}
          pnr={lock.pnr}
          onSaved={handleRemarkSaved}
        />
      )}
    </>
  );
};

export default LockGuardProvider;