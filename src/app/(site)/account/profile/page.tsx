import type { Metadata } from "next";
import { requirePageUser } from "@/lib/auth";
import { ProfileForms } from "@/components/account/profile-forms";

export const metadata: Metadata = {
  title: "پروفایل من",
};

/** Customer profile: personal info + password change. */
export default async function ProfilePage() {
  const user = await requirePageUser("/account/profile");

  return (
    <div className="max-w-2xl">
      <ProfileForms
        user={{
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          role: user.role,
          createdAt: user.createdAt.toISOString(),
        }}
      />
    </div>
  );
}
