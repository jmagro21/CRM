import { redirect } from 'next/navigation';
import DashboardContent from '@/components/DashboardContent';

export default async function DashboardPage() {
  return <DashboardContent />;
}
