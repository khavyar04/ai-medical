"use client";
import { createContext } from "react";

// 👇 Define and export the type
export type UserDetail = {
  name: string;
  email: string;
  credits: number;
};

export type UserDetailContextType = {
  userDetail: UserDetail | undefined;
  setUserDetail: React.Dispatch<React.SetStateAction<UserDetail | undefined>>;
};

// 👇 Export the context
export const UserDetailContext = createContext<UserDetailContextType | undefined>(undefined);
