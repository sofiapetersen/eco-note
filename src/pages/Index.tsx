import FinancialDashboard from '@/components/FinancialDashboard';
import AuthPage from '@/components/AuthPage';
import { useAuth } from '@/contexts/AuthContext';

const Index = () => {
  const { user } = useAuth();
  
  return user ? <FinancialDashboard /> : <AuthPage />;
};

export default Index;
