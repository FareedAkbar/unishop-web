import React, { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import type { SubmitHandler } from "react-hook-form"; // Use import type
import { zodResolver } from "@hookform/resolvers/zod";
import { type z } from "zod";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { cn } from "~/lib/utils";
import Link from "next/link";
import { LoginSchema } from "./schema";
import { useAuthContext } from "~/Context/AuthContext";
import { useToast } from "~/hooks/use-toast";
import { type LoginResponse } from "~/types/loginResponse";
// import Spinner from "../spinner";
// import { FaFacebook, FaInstagram, FaTwitter } from "react-icons/fa";
import Button from "../ui-components/Button";
import GoogleLoginButton from "~/app/(auth)/login/googleLogin";
import { useRouter } from "next/navigation";

type FormValues = z.infer<typeof LoginSchema>;
interface LoginFormProps {
  setView: (payload: string) => void;

  setLoginResponse: (payload: LoginResponse) => void;
}

export default function SignupFormDemo({
  setView,
  setLoginResponse,
}: LoginFormProps) {
  const { login, sendOTP, loginWeb } = useAuthContext();
  const [loader, setLoader] = useState(false);
  const { toast } = useToast();
  const {
    register,
    handleSubmit,

    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(LoginSchema),
  });
  const firstInputRef = useCallback((element: HTMLInputElement | null) => {
    if (element) {
      element.focus(); // Auto-focus
    }
  }, []);
  const router = useRouter();

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      setLoader(true);
      // const res = await login(data);
      const res = await loginWeb(data);
      if (typeof res !== "boolean" && res.status) {
        // const response = await sendOTP({
        //   customer_id: res?.data.customer_id,
        //   email: res?.data.email,
        // });
        // if (typeof response !== "boolean" && response.status) {
        //   console.log(res);
        //   setView("Verify-Otp");
        // }
        router.push("/");
        setLoginResponse(res);
        setLoader(false);
      }
    } catch (err) {
      const errorMessage =
        (err as Error).message || "An unknown error occurred";
      setLoader(false);
      toast({
        title: "Login Failed",
        variant: "destructive",
        description: errorMessage,
      });
    }
  };

  return (
    <div className="flex items-center justify-center bg-transparent pt-20 lg:h-screen lg:pt-0">
      <div className="z-30 mx-auto w-full max-w-md rounded-xl border border-gray-200 dark:border-slate-800 bg-white p-4 shadow-input dark:bg-slate-900 md:rounded-2xl md:p-8">
        {/* {loader && <Spinner />} */}
        <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-200">
          Pulse Perks Login
        </h2>
        <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
          Login to UniShop using your Pulse Perks membership credentials
        </p>

        <form className="mb-2 mt-8" onSubmit={handleSubmit(onSubmit)}>
          <LabelInputContainer className="mb-4">
            <Label required htmlFor="email">
              Email Address
            </Label>
            <Input
              id="email"
              placeholder="projectmayhem@fc.com"
              type="email"
              autoComplete="email"
              {...register("email")}
              ref={(e) => {
                register("email").ref(e);
                firstInputRef(e); // Custom autofocus ref
              }}
            />
            {errors.email && (
              <p className="text-sm text-red-500">{errors.email.message}</p>
            )}
          </LabelInputContainer>
          <LabelInputContainer className="mb-4">
            <Label required htmlFor="password">
              Password
            </Label>
            <Input
              id="password"
              placeholder="••••••••"
              type="password"
              onSubmit={handleSubmit(onSubmit)}
              autoComplete="current-password"
              {...register("user_password")}
            />
            {errors.user_password && (
              <p className="text-sm text-red-500">
                {errors.user_password.message}
              </p>
            )}
          </LabelInputContainer>
          <div className="mb-4 flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs text-red-500 hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <div className="mx-auto flex max-w-sm flex-col justify-center">
            <Button
              title="Login"
              onClick={() => {
                //
              }}
              width="w-full"
              type="submit"
              loading={loader}
            />

            <div className="mt-2 flex flex-col items-center justify-center sm:flex-row">
              <p>{`I don't have an account, `}</p>
              <Link
                href="/signup"
                // href="https://pulse.uow.edu.au/pulseperks/"
                // target="_blank"
                className="ml-1 text-red-500"
              >
                SignUp
              </Link>
            </div>
          </div>
          {/* <div className="mt-6 flex flex-col items-center">
          <div className="mb-2 text-gray-500">Sign In With</div>
          <div className="flex space-x-4">
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 transition hover:bg-blue-600">
              <FaTwitter className="text-white" />
            </button>
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-pink-500 to-yellow-500 transition hover:from-pink-600 hover:to-yellow-600">
              <FaInstagram className="text-white" />
            </button>
            <button className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-800 transition hover:bg-blue-900">
              <FaFacebook className="text-white" />
            </button>
          </div>
        </div> */}
        </form>
        {/* <GoogleLoginButton /> */}
      </div>
    </div>
  );
}

const LabelInputContainer = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <div className={cn("flex w-full flex-col space-y-2", className)}>
      {children}
    </div>
  );
};
