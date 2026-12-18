"use client";
import * as React from "react";
import { cn } from "~/lib/utils";
import { useMotionTemplate, useMotionValue, motion } from "framer-motion";
import { type get_address_from_email } from "~/types/checkoutForm";
import { useAuthContext } from "~/Context/AuthContext";
import { API_ROUTES } from "~/constants/api-routes";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const InputEmail = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & {
  value?: string; // New prop explicitly defined
  error?: string;
  onMemberEmailDetected?: (email: string) => void;
  onGuestEmailConfirmed?: (email: string) => void;
}>(
  ({ className, type = "email", value, error, onMemberEmailDetected, onGuestEmailConfirmed, ...props }, ref) => {
    const radius = 100;
    const [visible, setVisible] = React.useState(false);
    const { addBillingAddress, isLoggedIn } = useAuthContext();
    const [debounceTimer, setDebounceTimer] = React.useState<NodeJS.Timeout | null>(null);
    const effectRan = React.useRef(false);

    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    const handleMouseMove = (event: React.MouseEvent<HTMLInputElement>) => {
      const { currentTarget } = event;
      const { left, top } = currentTarget.getBoundingClientRect();

      mouseX.set(event.clientX - left);
      mouseY.set(event.clientY - top);
    };

    const fetchAddresses = async (email: string) => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_PASSKEY_BOOKNET}api/customer/address?email=${encodeURIComponent(email)}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.NEXT_PUBLIC_PASSKEY_TOKEN}`,
            },
          },
        );

        const result: get_address_from_email = (await response.json()) as get_address_from_email;

        if (result?.status) {
          addBillingAddress(result?.data ?? null);
        } else {
          addBillingAddress(null);
        }
      } catch (error) {
        console.error("Error fetching api/customer/address?email:", error);
      }
    };

    const fetchData = async (email: string) => {
      const trimmedEmail = email.trim();
      if (!emailRegex.test(trimmedEmail)) return;

      if (isLoggedIn) {
        void fetchAddresses(trimmedEmail);
        return;
      }

      try {
        const checkRes = await fetch(API_ROUTES.GUEST_CHECKOUT_CHECK_EMAIL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_PASSKEY_TOKEN}`,
          },
          body: JSON.stringify({ email: trimmedEmail }),
        });

        const checkJson = (await checkRes.json()) as {
          status?: boolean;
          data?: { exists?: boolean; is_member?: boolean; is_guest?: boolean };
        };

        if (checkJson?.status && checkJson?.data?.is_member) {
          addBillingAddress(null);
          onMemberEmailDetected?.(trimmedEmail);
          return;
        }

        if (checkJson?.status && checkJson?.data?.is_guest) {
          onGuestEmailConfirmed?.(trimmedEmail);
          void fetchAddresses(trimmedEmail);
          return;
        }

        addBillingAddress(null);
        onGuestEmailConfirmed?.(trimmedEmail);
      } catch (err) {
        console.error("Error checking guest checkout email:", err);
      }
    };

    const callApi = async (email: string) => {
      void fetchData(email);
    };

    React.useEffect(() => {
      if (effectRan.current) return;
      if (!value || !isLoggedIn) return;
      void fetchAddresses(value);
      effectRan.current = true;
    }, [value, isLoggedIn]);

    const handleChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const val = event.target.value;

      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }

      const newTimer = setTimeout(() => {
        if (emailRegex.test(val.trim())) {
          void callApi(val.trim());
        }
      }, 800);

      setDebounceTimer(newTimer);
    };

    React.useEffect(() => {
      // Cleanup on unmount
      return () => {
        if (debounceTimer) {
          clearTimeout(debounceTimer);
        }
      };
    }, [debounceTimer]);


    return (
      <>
        <motion.div
          style={{
            background: useMotionTemplate`
            radial-gradient(
              ${visible ? radius + "px" : "0px"} circle at ${mouseX}px ${mouseY}px,
              var(--red-500),
              transparent 80%
            )
          `,
          }}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setVisible(true)}
          onMouseLeave={() => setVisible(false)}
          className="p-[2px] rounded-lg transition duration-300 group/input"
        >
          <input
            type={type}
            className={cn(
              `block w-full border border-gray-300 dark:border-slate-600 bg-gray-50 dark:bg-slate-700 text-black dark:text-white shadow-input rounded-md px-3 py-2.5 text-sm 
              file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-neutral-300 dark:placeholder:text-neutral-500 
              focus-visible:outline-none focus-visible:ring-[2px] focus-visible:ring-red-400 dark:focus-visible:ring-red-600 input
              disabled:cursor-not-allowed disabled:opacity-50
              dark:shadow-[0px_0px_1px_1px_var(--neutral-700)]
              group-hover/input:shadow-none transition duration-400`,
              className
            )}
            ref={ref}
            onInput={handleChange}
            //   value={email}
            {...props}
          />
        </motion.div>
        {error && (
          <p className="no-custom-typography mt-1 text-xs text-red-500">
            {error}
          </p>
        )}
      </>
    );
  }
);

InputEmail.displayName = "Input";

export { InputEmail };
