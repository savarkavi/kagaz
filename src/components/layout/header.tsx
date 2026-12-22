import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Image from "next/image";
import { Suspense } from "react";
import { Button } from "../ui/button";

const Header = () => {
  return (
    <header className="fixed top-0 z-40 flex w-full items-center justify-end gap-4 border-b bg-background/95 px-4 py-1 backdrop-blur-xs">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between">
        <div className="relative w-12 h-12">
          <Image
            src="/placeholder-logo.svg"
            alt="logo"
            fill
            className="object-contain"
          />
        </div>
        <Suspense>
          <Show when="signed-out">
            <div className="flex items-center gap-4">
              <SignInButton>
                <Button variant="outline">Sign In</Button>
              </SignInButton>
              <SignUpButton>
                <Button>Sign Up</Button>
              </SignUpButton>
            </div>
          </Show>
          <Show when="signed-in">
            <UserButton />
          </Show>
        </Suspense>
      </div>
    </header>
  );
};

export default Header;
