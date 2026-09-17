import { storePlans } from "@/config/store-plans";

const planBySlug = new Map(storePlans.map((plan) => [plan.slug, plan]));

export type RegistrationIntent = "sell";

export type RegistrationContext = {
  intent: RegistrationIntent | null;
  planSlug: string | null;
  planName: string | null;
};

function readParam(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw.trim() : undefined;
}

export function resolveRegistrationContext(searchParams: {
  intent?: string | string[];
  plan?: string | string[];
}): RegistrationContext {
  const intentValue = readParam(searchParams.intent);
  const intent = intentValue === "sell" ? "sell" : null;

  if (intent !== "sell") {
    return { intent: null, planSlug: null, planName: null };
  }

  const planSlug = readParam(searchParams.plan);
  const plan = planSlug ? planBySlug.get(planSlug) : undefined;

  return {
    intent,
    planSlug: plan?.slug ?? null,
    planName: plan?.name ?? null,
  };
}

export function registrationShellCopy(context: RegistrationContext): {
  title: string;
  description: string;
} {
  if (context.intent === "sell" && context.planName) {
    return {
      title: "Create your seller account",
      description: `Register to continue with the ${context.planName} space plan. After creating your account, sign in to finish setup.`,
    };
  }

  if (context.intent === "sell") {
    return {
      title: "Create your seller account",
      description:
        "Register to start selling on NaijaStyleHub. After creating your account, sign in to continue.",
    };
  }

  return {
    title: "Create your account",
    description: "Join NaijaStyleHub to shop and save your favourites.",
  };
}
