import React from "react";
import Image from "next/image";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";

const menuOptions = [
  { id: 1, name: "Home", path: "/dashboard" },
  { id: 2, name: "History", path: "/history" },
  { id: 3, name: "Pricing", path: "/pricing" },
  { id: 4, name: "Profile", path: "/profile" },
];

export default function AppHeader(): React.JSX.Element {
  return (
    <header className="flex items-center justify-between p-4 shadow px-10 md:px-20 lg:px-40">
      {/* Left: Logo + Menu */}
      <div className="flex items-center">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image
            src="/l.png"
            alt="CliniDoc"
            width={40}
            height={40}
            className="cursor-pointer hover:opacity-90 transition-opacity"
          />
          <span className="text-xl font-bold text-gray-800 hover:text-blue-600 transition-colors">
            CliniDoc
          </span>
        </Link>

        {/* Menu Options */}
        <nav className="flex gap-8 ml-12">
          {menuOptions.map((option) => (
            <Link key={option.id} href={option.path}>
              <h2 className="hover:font-bold cursor-pointer transition-all hover:text-blue-600">
                {option.name}
              </h2>
            </Link>
          ))}
        </nav>
      </div>

      {/* Right: User Button */}
      <UserButton />
    </header>
  );
}