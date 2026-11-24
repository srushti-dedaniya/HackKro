import { redirect } from "next/navigation";

export default function ParticipantLoginRedirect() {
  redirect("/login");
}
