import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Sign in | Marketly",
  description:
    "Sign in to your Marketly dashboard to manage products, track orders, and grow your store — with zero platform fees.",
  alternates: {
    canonical: "/login",
  },
  robots: {
    index: false,
    follow: true,
  },
};

type LoginSearchParams = Record<string, string | string[] | undefined>;

function getParam(params: LoginSearchParams, key: string): string {
  const value = params[key];
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;
  const error = getParam(params, "error");
  const errorCode = getParam(params, "errorCode");
  const isMergeRequired =
    Boolean(error) && errorCode === "ACCOUNT_MERGE_REQUIRED";
  const audience = getParam(params, "intent") === "seller" ? "seller" : "buyer";

  return (
    <AuthForm
      audience={audience}
      initialMode={isMergeRequired ? "merge" : "login"}
      initialParams={{
        redirectUrl:
          getParam(params, "redirect_url") || getParam(params, "redirect"),
        reason: getParam(params, "reason"),
        error,
        errorCode,
        message: getParam(params, "message"),
        email: getParam(params, "email"),
        mergeToken: getParam(params, "mergeToken"),
        name: getParam(params, "name"),
        avatar: getParam(params, "avatar"),
      }}
    />
  );
}
