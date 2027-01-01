/* eslint-disable max-len */
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const db = () => getFirestore();
const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** The email addresses of an organization's active owners. */
export async function ownerEmails(organizationId: string): Promise<string[]> {
  const owners = await db()
    .collection("organizationMemberships")
    .where("organizationId", "==", organizationId)
    .where("role", "==", "org_owner")
    .get();

  const emails = await Promise.all(
    owners.docs
      .filter((document) => document.data().active === true)
      .map(async (document) => {
        const userId = clean(document.data().userId);
        const profile = (await db().collection("users").doc(userId).get()).data() ?? {};
        let email = clean(profile.email);

        if (!email) {
          try {
            email = clean((await getAuth().getUser(userId)).email);
          } catch {
            email = "";
          }
        }

        return email.toLowerCase();
      }),
  );

  return [...new Set(emails.filter(Boolean))];
}
