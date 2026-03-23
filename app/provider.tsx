'use client';
import axios from 'axios';
import { useEffect } from 'react';
import { useUser } from '@clerk/nextjs';

const CreateNewUser = async (user: any) => {
  try {
    // ✅ FIXED: Extract clean fields from Clerk user object
    // The raw Clerk user object has a complex structure that the API doesn't understand.
    // We extract only the fields we need and send a clean payload.
    const payload = {
      user: {
        clerkId: user.id,
        name: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Guest',
        email: user.primaryEmailAddress?.emailAddress || '',
        imageUrl: user.imageUrl || '',
      },
    };

    console.log('🔄 Creating user:', payload.user.email);

    const result = await axios.post('/api/users', payload);

    console.log('✅ User creation response:', result.data);
    return result.data;

  } catch (error: any) {
    console.error('❌ Error creating user:', error);
    console.error('Response data:', error.response?.data);
    console.error('Response status:', error.response?.status);
    throw error;
  }
};

export default function Providers({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();

  useEffect(() => {
    if (isLoaded && user) {
      CreateNewUser(user).catch((err) => {
        // Non-fatal: user creation failure shouldn't block the app
        console.error('Failed to create user (non-fatal):', err);
      });
    }
  }, [isLoaded, user]);

  return <>{children}</>;
}