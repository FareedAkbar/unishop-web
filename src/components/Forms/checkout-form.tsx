"use client";
import React, { useState, useEffect, use } from "react";
import { useForm, Controller } from "react-hook-form";
import type { SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type z } from "zod";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { cn } from "~/lib/utils";
import { SignupSchema } from "./schema";
import {
  Select as RadixSelect,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "~/components/ui/select";
// import isEmpty from "lodash/isEmpty";

// import { getCachedCountriesList } from "~/_actions/country";
// import type { CountriesData, Country, State } from "~/types/country";
import { useAuthContext } from "~/Context/AuthContext";
import { useRouter } from "next/navigation";
import states from "../constants/Australia";
import cities from "../constants/cities";
import { PhoneNumberInput } from "../ui/phoneNumberInput";
import { v5 as uuidv5 } from "uuid";
import {
  type address,
  type checkoutBooknetResponse,
  type CheckoutForm,
  type add_address_from_customer_id,
} from "~/types/checkoutForm";
import Button from "../ui-components/Button";
import { InputEmail } from "../Fields/email_field";
import { useToast } from "~/hooks/use-toast";
import { ScrollArea } from "../ui/scroll-area";
import { BsPencilSquare } from "react-icons/bs";
import { BsPlusCircle } from "react-icons/bs";
import { error } from "console";
import Link from "next/link";
import { Countries_States } from "../constants/countries_states";
import _, { get } from "lodash";
import { API_ROUTES } from "~/constants/api-routes";
import type UserType from "~/types/userType";
type CheckoutFormValues = z.infer<typeof SignupSchema>;

interface checkout {
  push?: boolean;
  disabled?: boolean;
  handleData?: (data: CheckoutForm) => void;
  title: string;
  subTitle?: string;
  pushPath?: string;
}

export default function CheckoutForm({
  push,
  handleData,
  disabled = false,
  title,
  subTitle,
  pushPath,
}: checkout) {
  const [stateOptions, setStateOptions] = useState<
    { value: number; label: string }[]
  >([]);

  const [selectedCountry, setSelectedCountry] = useState<string>();
  const router = useRouter();

  const { toast } = useToast();
  const {
    checkoutData,
    checkoutFormData,
    billing_address,
    userInfo,
    isLoggedIn,
    loginWithVerifiedCustomer,
    addBillingAddress,
    CheckoutApi,
  } = useAuthContext();
  const [loader, setLoader] = useState(false);
  const [addressIndex, setAddressIndex] = useState(0);
  const [showFormFields, setShowFormFields] = useState(true);

  // Guest checkout -> Member email OTP verification modal state
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [memberEmailPending, setMemberEmailPending] = useState("");
  const [otpStep, setOtpStep] = useState<"choice" | "otp">("choice");
  const [otpCode, setOtpCode] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");

  const handleMemberEmailDetected = (email: string) => {
    if (isLoggedIn) return;
    setMemberEmailPending(email.trim());
    setOtpStep("choice");
    setOtpCode("");
    setOtpError("");
    setMemberModalOpen(true);
  };

  const handleSendMemberOtp = async () => {
    if (!memberEmailPending) return;
    setOtpLoading(true);
    setOtpError("");
    try {
      const res = await fetch(API_ROUTES.GUEST_CHECKOUT_SEND_OTP, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_PASSKEY_TOKEN}`,
        },
        body: JSON.stringify({ email: memberEmailPending }),
      });
      const json = (await res.json()) as { status?: boolean; message?: string };
      if (json?.status) {
        setOtpStep("otp");
        toast({
          title: "OTP Sent",
          variant: "success",
          description: `Verification code sent to ${memberEmailPending}`,
        });
      } else {
        setOtpError(json?.message ?? "Failed to send OTP. Please try again.");
      }
    } catch {
      setOtpError("Failed to send OTP. Please try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyMemberOtp = async () => {
    if (!memberEmailPending || !otpCode.trim()) {
      setOtpError("Please enter the OTP sent to your email.");
      return;
    }
    setOtpLoading(true);
    setOtpError("");
    try {
      const res = await fetch(API_ROUTES.GUEST_CHECKOUT_VERIFY_OTP, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_PASSKEY_TOKEN}`,
        },
        body: JSON.stringify({
          email: memberEmailPending,
          otp: otpCode.trim(),
        }),
      });
      const json = (await res.json()) as {
        status?: boolean;
        token?: string;
        data?: UserType;
        addresses?: address[];
        message?: string;
      };
      if (json?.status && json?.data && json?.token) {
        loginWithVerifiedCustomer(json.data, json.token, json.addresses ?? null);
        setMemberModalOpen(false);
        setOtpStep("choice");
        setOtpCode("");
        toast({
          title: "Email Verified",
          variant: "success",
          description: "Welcome back! Member discounts and saved addresses are now active.",
        });
      } else {
        setOtpError(json?.message ?? "Invalid or expired OTP.");
      }
    } catch {
      setOtpError("OTP verification failed. Please try again.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleContinueAsGuestWithDifferentEmail = () => {
    setValue("email", "", { shouldValidate: false });
    if (typeof document !== "undefined") {
      const emailEl = document.getElementById("email") as HTMLInputElement | null;
      if (emailEl) {
        emailEl.value = "";
        emailEl.focus();
      }
    }
    addBillingAddress(null);
    setMemberEmailPending("");
    setMemberModalOpen(false);
    setOtpStep("choice");
    setOtpCode("");
    setOtpError("");
    toast({
      title: "Use a Different Email",
      description: "Please enter a non-member or guest email address to continue as a guest.",
    });
  };

  const defaultValues = billing_address
    ? {
      ...checkoutData,
      address: billing_address[addressIndex]?.address,
      postal_code: billing_address[addressIndex]?.postal_code,
      phone_number: billing_address[addressIndex]?.phone_number,
      country: billing_address[addressIndex]?.country,
      city: billing_address[addressIndex]?.city ?? "",
      state: billing_address[addressIndex]?.state ?? "",
    }
    : {};

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(SignupSchema),
    defaultValues,
  });

  const getCitiesForState = (stateId: string | null) => {
    const foundState = cities.find((city) => city.stateCode === stateId);
    return foundState ? foundState.city : [];
  };

  //   useEffect(() => {

  //     if (!checkoutData) return;
  //     setValue("country", checkoutData?.address?.[0]?.country ?? "");
  //     setValue(
  //       "state", checkoutData?.address?.[0]?.state ?? ""
  //     )
  //     setValue("city", checkoutData?.address?.[0]?.city ?? "");
  //     console.log("checkoutDataaaaaa",checkoutData)
  // }, [checkoutData]);

  const handleStateChange = (e: string) => {
    const stateId = e;

    const x = states;
    const selectedStateName =
      x?.find((state) => state.countryCode == stateId)?.label ?? "";

    setValue("state", selectedStateName); // Set human-readable name
    setValue("city", "");
    // setCityOptions(getCitiesForState(stateId));
  };

  const handleCountryChange = (selectedCountryName: string) => {
    const selectedCountry = Countries_States.find(
      (country) => country.name === selectedCountryName,
    );
    setSelectedCountry(selectedCountryName);
    setValue("state", "");
    setValue("city", "");
    if (selectedCountry) {
      const states = selectedCountry.states.map((state) => ({
        value: state.id,
        label: state.name,
      }));
      setStateOptions(states);
    } else {
      setStateOptions([]);
    }
    // setStateOptions(Countries_States[country]);
  };

  const getObjectFromArray = (obj: address): address | null => {
    return billing_address
      ? (billing_address.find(
        (item) =>
          item.address === obj.address &&
          item.second_address === obj.second_address &&
          item.country === obj.country &&
          item.city === obj.city &&
          item.state === obj.state &&
          item.postal_code === obj.postal_code &&
          item.country_code === obj.country_code &&
          item.phone_number === obj.phone_number,
      ) ?? null) // Return null if no match is found
      : null;
  };

  const addAddress = async (address: address, data: CheckoutForm) => {
    const payload = {
      ...address,
      customer_id: data.customer_id,
      address_type: "Shipping Address",
    };
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_PASSKEY_BOOKNET}api/customer/address`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_PASSKEY_TOKEN}`,
          },
          body: JSON.stringify(payload),
        },
      );


      const result: add_address_from_customer_id =
        (await response.json()) as add_address_from_customer_id;

      // Check if result has the expected structure
      if (result?.status && result?.data) {
        const newCheckoutData = {
          ...data,
          ...(!isLoggedIn ? { customer_type: 6 } : {}),
          address: [result?.data],
        };
        if (pushPath) {
          void checkoutFormData(newCheckoutData).then(() =>
            router.push(pushPath),
          );
        }

        toast({
          title: "Shipping Address Added",
          variant: "success",
          description: "New Shipping Address is Added",
        });
      } else {
        console.error(
          "Unexpected result structure api/customer/address?email:",
          result,
        );
      }
    } catch (error) {
      console.error("Error fetching api/customer/address?email:", error);
    }
  };

  const onSubmit: SubmitHandler<CheckoutFormValues> = async (data) => {
    const submittedEmail = (userInfo?.email ?? data.email ?? "").trim();

    // Guard: block member email in guest checkout unless verified via OTP
    if (!isLoggedIn && submittedEmail) {
      try {
        const checkRes = await fetch(API_ROUTES.GUEST_CHECKOUT_CHECK_EMAIL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_PASSKEY_TOKEN}`,
          },
          body: JSON.stringify({ email: submittedEmail }),
        });
        const checkJson = (await checkRes.json()) as {
          status?: boolean;
          data?: { is_member?: boolean };
        };
        if (checkJson?.status && checkJson?.data?.is_member) {
          addBillingAddress(null);
          handleMemberEmailDetected(submittedEmail);
          return;
        }
      } catch (err) {
        console.error("Error verifying member email on submit:", err);
      }
    }

    // Get the human-readable state name based on the selected state ID
    const selectedStateName = data.state
      ? (stateOptions.find((state) => state.value.toString() === data.state)
        ?.label ?? "")
      : "";
    const newCountry =
      Countries_States.find((country) => country.name === selectedCountry)
        ?.name ?? selectedCountry;
    // // Find the city options based on the selected state code
    // const foundState = cities.find((state) => state.stateCode === data.state);

    // // Get the selected city name
    // const selectedCityName = foundState
    //   ? (foundState.city.find((city) => city.value.toString() === data.city)
    //       ?.label ?? "")
    //   : "";

    // Prepare the updated data object for submission
    const NAMESPACE = uuidv5("uniShop", uuidv5.URL);

    const uuid = uuidv5(userInfo?.email ?? data.email ?? "", NAMESPACE);
    function DeclineSnackMessage() {
      toast({
        title: "Checkout Declined",
        variant: "destructive",
        description: "Something went wrong. Please try again.",
      });
    }
    // create new address object
    const newAddress = {
      address: data?.address,
      second_address: data.address,
      country: selectedCountry,
      city: data?.city,
      state: stateOptions
        .find((state) => state?.value === Number(data?.state))
        ?.label.toString(),
      postal_code: data.postal_code,
      country_code: '+' + Countries_States.find((country) => country.name === selectedCountry)?.phone_code,
      // Countries_States.find((country) => country.name === selectedCountry)
      //   ?.iso3 ?? selectedCountry,
      phone_number: data.phone_number,
      // phone_code:
      //   Countries_States.find((country) => country.name === selectedCountry)
      //     ?.phone_code ?? "",
      default_status: 1,
    };
    // compare address from the form and previous billing address and if yes then pick address from previous billing address
    const xx =
      billing_address && getObjectFromArray(newAddress)
        ? [getObjectFromArray(newAddress)!]
        : [newAddress];

    const updatedData = {
      ...data,
      phone_code:
        Countries_States.find((country) => country.name === selectedCountry)
          ?.phone_code ?? "",
      email: userInfo?.email ?? data.email ?? "",
      country: selectedCountry,
      stateCode: stateOptions
        .find((state) => state?.value === Number(data?.state))
        ?.value.toString(),
      state: stateOptions
        .find((state) => state?.value === Number(data?.state))
        ?.label.toString(),
      city: data.city,
      customer_id: userInfo?.customer_id ?? null,
      country_code: '+' + Countries_States.find((country) => country.name === selectedCountry)?.phone_code,
      // Countries_States.find((country) => country.name === selectedCountry)
      //   ?.iso3 ?? selectedCountry,
      address: xx,
      customer_type_id: 6,
      uuid: userInfo?.uuid ?? uuid,
      first_name: userInfo?.first_name ?? "",
      last_name: userInfo?.last_name ?? "",
      account_type: "Layby Account",
      web_checkout: true,
      web_signup: true,
      item_condition_type: "Normal"
    };

    try {
      // await checkoutFormData(updatedData);
      setLoader(true);
      await CheckoutApi(updatedData)
        .then(async (res: checkoutBooknetResponse) => {
          setLoader(false);
          if (res.status && res?.data?.customer_id) {
            // check if the page render from checkout page or signup page
            if (push && pushPath) {
              // check if the user already have billing address and want to add a new address
              if (
                billing_address &&
                billing_address?.length > 0 &&
                !getObjectFromArray(newAddress)
              ) {
                await addAddress(newAddress, {
                  ...res?.data,
                  ...(!isLoggedIn ? { customer_type: 6 } : {}),
                });
              } else {
                const newCheckoutData = {
                  ...res?.data,
                  ...(!isLoggedIn ? { customer_type: 6 } : {}),
                  address: xx,
                };
                void checkoutFormData(newCheckoutData).then(() =>
                  router.push(pushPath),
                );
              }
            }
            if (!push && handleData) {
              handleData({
                ...res?.data,
                ...(!isLoggedIn ? { customer_type: 6 } : {}),
              });
            }
          } else {
            DeclineSnackMessage();
          }
        })
        .catch((err) => {
          setLoader(false);
          console.log(err);
          DeclineSnackMessage();
        });
      // router.push("placeorder");

      // router.push("placeorder");
    } catch (error) {
      setLoader(false);
      DeclineSnackMessage();
      console.error("Failed to checkout:", error);
    }
  };

  useEffect(() => {
    if (userInfo) {
      setValue("email", userInfo?.email ?? "");
    }
  }, [userInfo]);
  // Load saved address index from localStorage
  useEffect(() => {
    if (typeof window !== "undefined" && billing_address && billing_address.length > 0) {
      const key = `SELECTED_ADDRESS_INDEX_${userInfo?.customer_id ?? "guest"}`;
      const savedIndex = localStorage.getItem(key);
      if (savedIndex !== null) {
        const parsed = Number(savedIndex);
        if (parsed < billing_address.length) {
          setAddressIndex(parsed);
        } else {
          setAddressIndex(0);
        }
      }
    }
  }, [billing_address, userInfo]);

  useEffect(() => {
    if (billing_address && billing_address.length > 0) {
      // Ensure we don't access out of bounds
      const activeIndex = addressIndex < billing_address.length ? addressIndex : 0;
      const selectedCountry = Countries_States.find(
        (country) => country.name === billing_address[activeIndex]?.country,
      );

      if (selectedCountry) {
        const states = selectedCountry.states.map((state) => ({
          value: state.id,
          label: state.name,
        }));
        setStateOptions(states);
      } else {
        setStateOptions([]);
      }
      setValue("address", billing_address[activeIndex]?.address ?? "");
      setValue("postal_code", billing_address[activeIndex]?.postal_code ?? "");
      setValue(
        "phone_number",
        billing_address[activeIndex]?.phone_number ?? "",
      );

      setValue("city", billing_address[activeIndex]?.city ?? "");

      const state = Countries_States.find(
        (country) =>
          country.name === billing_address[activeIndex]?.country,
      )?.states?.find(
        (state) =>
          state.name.toString() === billing_address[activeIndex]?.state,
      );
      setValue("state", state?.id.toString() ?? "");
      setSelectedCountry(billing_address[activeIndex]?.country ?? "");
      setValue(
        "country",
        Countries_States.find(
          (country) =>
            country.name === billing_address[activeIndex]?.country,
        )?.name ?? "",
      );
    }
  }, [addressIndex, billing_address]);

  const onChange = (val: number) => {
    setAddressIndex(val);
    if (typeof window !== "undefined") {
      const key = `SELECTED_ADDRESS_INDEX_${userInfo?.customer_id ?? "guest"}`;
      localStorage.setItem(key, val.toString());
    }
  };

  useEffect(() => {
    if (!billing_address?.[0]) return;
    setShowFormFields(false);
  }, [billing_address]);
  useEffect(() => {
    console.log("errors", errors);
    if (errors && !_.isEmpty(errors) && !showFormFields) {
      const firstError = Object.values(errors)[0];
      const errorMessage = firstError?.message?.toString() ?? "Something went wrong. Please try with different address.";
      toast({
        title: "Address Error",
        variant: "destructive",
        description: errorMessage,
      });
    }
  }, [errors]);

  return (
    <div className="mx-auto w-full rounded-lg border dark:border-gray-500 shadow-lg bg-gray-50 p-4 dark:bg-slate-900 md:rounded-2xl md:p-8">
      <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-200">
        {title}
      </h2>
      {subTitle && (
        <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
          {subTitle}
        </p>
      )}

      <form className="mb-4 mt-8" onSubmit={handleSubmit(onSubmit)}>
        {!userInfo?.email && (
          <LabelInputContainer className="mb-4">
            <Label htmlFor="email" required>
              Email Address
            </Label>
            <InputEmail
              id="email"
              placeholder="projectmayhem@fc.com"
              type="email"
              value={checkoutData?.email ?? ""}
              error={errors.email?.message}
              onMemberEmailDetected={handleMemberEmailDetected}
              {...register("email")}
            />
          </LabelInputContainer>
        )}

        {billing_address?.[0] && (
          <div
            className="flex cursor-pointer justify-end text-red-500"
            onClick={() => setShowFormFields(!showFormFields)}
          >
            {showFormFields ? (
              <div className="flex items-center">
                {<BsPencilSquare />}{" "}
                <div className="ml-1">Use Existing Address</div>
              </div>
            ) : (
              <div className="flex items-center">
                {<BsPlusCircle />}{" "}
                <div className="ml-1">Add New Shipping Address</div>
              </div>
            )}
          </div>
        )}
        {!showFormFields && billing_address?.[0] && (
          <ScrollArea className="mb-2 mt-2 h-[19rem] flex-1 rounded-xl border dark:border-gray-500  p-4 dark:bg-slate-800">
            {billing_address?.map((item, index) => (
              <React.Fragment key={index}>
                <div className={`m-2 rounded-lg border  p-2 shadow-input  md:rounded-2xl ${addressIndex === index ? "bg-red-500/20 border-red-500" : "bg-white dark:bg-slate-900 border-gray-400 dark:border-gray-600"} cursor-pointer`} onClick={() => onChange(index)}>
                  <label className="flex items-center gap-4 cursor-pointer">
                    <input
                      type="radio"
                      value={index}
                      checked={addressIndex === index}
                      onChange={() => onChange(index)}
                      className="form-radio accent-red-500"
                    />
                    <div>
                      <div className="font-medium">
                        Shipping Address {index + 1}: {item.phone_number}{" "}
                      </div>
                    </div>
                  </label>
                  <div className="flex">
                    <div className="mr-2 rounded py-0.5 text-[8px] text-sm font-semibold">
                      Home:{" "}
                    </div>
                    <div>{item.address}</div>
                  </div>
                  <div className="mb-4 flex">
                    <div className="mr-2 text-sm font-semibold text-gray-600 dark:text-gray-400">
                      Region:{" "}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {item.country}, {item.state}, {item.city},{" "}
                      {item.postal_code}
                    </div>
                  </div>
                </div>

                {/* <div className="font-semibold">Shipping Address {index + 1} </div>
            <div className="flex"><div className="font-semibold mr-2">Address: </div><div>{item.address}</div></div>
            <div className="flex"><div className="font-semibold mr-2">State: </div><div>{item.state}</div></div>
            <div className="flex mb-3"><div className="font-semibold mr-2">City: </div><div>{item.city}</div></div> */}
              </React.Fragment>
            ))}
          </ScrollArea>
        )}
        {(!billing_address?.[0] || showFormFields) && (
          <>
            <LabelInputContainer className="mb-4">
              <Label htmlFor="address" required>
                Street Address
              </Label>
              <Input
                id="address"
                placeholder="123 Main St"
                type="text"
                error={errors.address?.message}
                {...register("address")}
              />
            </LabelInputContainer>
            <div className="mb-4 flex flex-col space-y-2 md:flex-row md:space-x-2 md:space-y-0">
              <LabelInputContainer>
                <Label htmlFor="postal_code" required>
                  Zip/Postal Code
                </Label>
                <Input
                  id="postal_code"
                  placeholder="12345"
                  type="text"
                  error={errors.postal_code?.message}
                  {...register("postal_code")}
                />
              </LabelInputContainer>
              <LabelInputContainer>
                {/* <Label htmlFor="country" required>
                  Country
                </Label>

                <Input
                  id="country"
                  placeholder=""
                  value="Australia"
                  type="text"
                  disabled
                  {...register("country")}
                /> */}
                <LabelInputContainer>
                  <Label htmlFor="country" required>
                    Country
                  </Label>
                  <Controller
                    name="country"
                    control={control}
                    render={({ field }) => (
                      <div>
                        <RadixSelect
                          value={field.value ? field.value : ""}
                          onValueChange={(val) => {
                            handleCountryChange(val); // Call your existing state change handler
                            field.onChange(val); // Update form state with the selected value
                          }}
                        >
                          <SelectTrigger className="w-full h-10 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-md text-sm capitalize">
                            <SelectValue placeholder="Select Country" />
                          </SelectTrigger>
                          <SelectContent>
                            {Countries_States.map((country) => (
                              <SelectItem key={country.name} value={country.name}>
                                {country.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </RadixSelect>
                        {errors.country && (
                          <p className="no-custom-typography mt-1 text-sm text-red-500">{errors.country.message}</p>
                        )}
                      </div>
                    )}
                  />
                </LabelInputContainer>
                {/* <Select
                    id="country"
                    name="country"
                    options={(countriesData?.countryData ?? []).map(
                      (country) => ({
                        value: country.iso2,
                        label: country.name,
                      }),
                    )}
                    loader={loader}
                    value={field.value ? field.value : ""}
                    placeholder="Select your country"
                    error={errors.country?.message}
                    onChange={(value) => {
                      handleCountryChange(value);
                      field.onChange(value);
                    }}
                  /> */}
              </LabelInputContainer>
            </div>

            <div className="mb-4 flex flex-col space-y-2 md:flex-row md:space-x-2 md:space-y-0">
              <LabelInputContainer>
                <Label htmlFor="state" required>
                  State/Province
                </Label>
                <Controller
                  name="state"
                  control={control}
                  render={({ field }) => (
                    <div>
                      <RadixSelect
                        value={field.value ? field.value : ""}
                        onValueChange={(val) => {
                          handleStateChange(val); // Call your existing state change handler
                          field.onChange(val); // Update form state with the selected value
                        }}
                        disabled={stateOptions.length === 0}
                      >
                        <SelectTrigger className="w-full h-10 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-md text-sm capitalize">
                          <SelectValue placeholder="Select your state/province" />
                        </SelectTrigger>
                        <SelectContent>
                          {stateOptions.map((state) => (
                            <SelectItem key={state.value} value={state.value.toString()}>
                              {state.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </RadixSelect>
                      {errors.state && (
                        <p className="no-custom-typography mt-1 text-sm text-red-500">{errors.state.message}</p>
                      )}
                    </div>
                  )}
                />
              </LabelInputContainer>
              <LabelInputContainer>
                <Label htmlFor="city" required>
                  City
                </Label>
                <Input
                  id="city"
                  placeholder=""
                  type="text"
                  error={errors.city?.message}
                  {...register("city")}
                />
              </LabelInputContainer>
            </div>
            <LabelInputContainer className="mb-4">
              <Label htmlFor="phone_number" required>
                Phone Number
              </Label>
              <div className="relative">
                {/* Plus symbol */}

                <Input
                  id={
                    "phone_number" +
                    (Countries_States.find(
                      (country) => country.name === selectedCountry,
                    )?.phone_code ?? "")
                  }
                  placeholder=""
                  type="text"
                  error={errors.phone_number?.message}
                  // value={getFieldValues(getValues("phone_number"))}
                  {...register("phone_number")}
                  className="pl-16" // increased padding for space
                />
              </div>
            </LabelInputContainer>
          </>
        )}

        {/* <div className="mb-4">
          <p className="mb-2 font-serif font-bold">Shipping Method</p>
          <div className="flex flex-col">
            <DynamicInput
              name="shippingMethod"
              options={shippingOptions}
              control={control}
              error={errors.shippingMethod?.message}
            />
          </div>
        </div> */}
        {/* <div className="mx-auto flex max-w-sm flex-col justify-center"> */}
        <Button
          title="Confirm &rarr;"
          type="submit"
          width="w-full"
          loading={loader}
          disabled={disabled}
          onClick={() => {
            //
          }}
          className="mt-4"
        />
        {/* <div className="mt-2 flex flex-col items-center justify-center sm:flex-row">
            <p>{`I don't have an account, `}</p>
            <Link href="login" className="ml-1 text-red-500">
              Login
            </Link>
          </div>
        </div> */}
      </form>

      {memberModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {otpStep === "choice" ? "Member Account Detected" : "Verify Member Email"}
            </h3>

            {otpStep === "choice" ? (
              <>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  The email <span className="font-semibold">{memberEmailPending}</span> belongs to a
                  registered member account. To use this email, please verify it via OTP, or
                  continue as a guest using a different email address.
                </p>

                {otpError && (
                  <p className="mt-2 text-xs text-red-500">{otpError}</p>
                )}

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    disabled={otpLoading}
                    onClick={() => void handleSendMemberOtp()}
                    className="w-full rounded-md bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {otpLoading ? "Sending OTP..." : "Verify Email with OTP"}
                  </button>
                  <button
                    type="button"
                    disabled={otpLoading}
                    onClick={handleContinueAsGuestWithDifferentEmail}
                    className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700"
                  >
                    Continue as Guest (Use Different Email)
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  Enter the verification code sent to{" "}
                  <span className="font-semibold">{memberEmailPending}</span>.
                </p>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter OTP"
                  className="mt-4 block w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2.5 text-center text-base tracking-widest text-black dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                />

                {otpError && (
                  <p className="mt-2 text-xs text-red-500">{otpError}</p>
                )}

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    disabled={otpLoading}
                    onClick={() => void handleVerifyMemberOtp()}
                    className="w-full rounded-md bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {otpLoading ? "Verifying..." : "Verify & Sign In"}
                  </button>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      disabled={otpLoading}
                      onClick={() => void handleSendMemberOtp()}
                      className="text-red-600 hover:underline disabled:opacity-50"
                    >
                      Resend OTP
                    </button>
                    <button
                      type="button"
                      disabled={otpLoading}
                      onClick={handleContinueAsGuestWithDifferentEmail}
                      className="text-gray-600 hover:underline dark:text-gray-300"
                    >
                      Use Different Email instead
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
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
