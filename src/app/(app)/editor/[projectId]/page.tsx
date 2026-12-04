import { auth } from "@clerk/nextjs/server";

export default async function ProjectEditor() {
  await auth.protect();

  return <div>ProjectEditor</div>;
}
