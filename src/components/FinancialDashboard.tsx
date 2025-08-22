import { useState, useMemo, useEffect } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip,
  BarChart,
  Bar
} from 'recharts';
import { 
  TrendingDown, 
  TrendingUp, 
  Plus, 
  Wallet, 
  Calendar as CalendarIcon,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  LogOut,
  RefreshCw,
  User
} from 'lucide-react';

import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';

import { ThemeToggle } from './ThemeToggle';

import { useAuth } from '@/contexts/AuthContext';
import ChatBot from './ChatBot';

interface Expense {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
}

const categories = [
  { name: 'Alimentação', color: '#ef4444' },
  { name: 'Transporte', color: '#3b82f6' },
  { name: 'Moradia', color: '#8b5cf6' },
  { name: 'Saúde', color: '#10b981' },
  { name: 'Educação', color: '#f59e0b' },
  { name: 'Entretenimento', color: '#ec4899' },
  { name: 'Roupas', color: '#06b6d4' },
  { name: 'Outros', color: '#64748b' }
];

export default function FinancialDashboard() {
  const { user, logout } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [newExpense, setNewExpense] = useState<{
    amount: string;
    category: string;
    description: string;
    date: Date;
  }>({
    amount: '',
    category: '',
    description: '',
    date: new Date()
  });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'7days' | 'currentMonth' | 'lastMonth' | '3months' | '6months' | 'year' | 'all'>('currentMonth');
  const [showHistory, setShowHistory] = useState(false);

  const fetchExpenses = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      setError(null);
      
      console.log('Carregando dados do Google Sheets...');
      console.log('Email do usuário:', user?.email);
      
      let lastError = null;
      let data = null;
      

      const primaryUrl = 'COLOCAR-WEBHOOK-AQUI';

      const webhookUrls = [
        primaryUrl,
        'COLOCAR-WEBHOOK-AQUI'
      ];
      
      for (const url of webhookUrls) {
        try {
          const isPostUrl = url === primaryUrl;
          
          const requestOptions = isPostUrl ? {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-cache'
            },
            body: JSON.stringify({
              user: user?.email,
              lastFetch: lastFetch?.toISOString()
            })
          } : {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'no-cache',
              'Accept': 'application/json'
            }
          };
          
          const response = await fetch(url, requestOptions);
          
          if (response.ok) {
            data = await response.json();
            console.log('Dados recebidos com sucesso');
          
          if (data && Array.isArray(data) && data.length > 0) {
            setError(null);
          }
            break; 
          } else {
            console.warn(`URL retornou status ${response.status}`);
            lastError = new Error(`Erro HTTP: ${response.status} na URL`);
          }
        } catch (urlError) {
          console.warn(`Erro na URL:`, urlError);
          lastError = urlError;
          continue; 
        }
      }
      

      if (data && Array.isArray(data)) {
        const formattedExpenses: Expense[] = data.map((item: any, index: number) => {
          let formattedDate = item.Data || item.data || new Date().toISOString().split('T')[0];
          
          if (formattedDate.includes('/')) {
            const [day, month, year] = formattedDate.split('/');
            formattedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
          
          return {
            id: item.row_number || item.ID || item.id || `expense-${index}-${Date.now()}`,
            amount: parseFloat(item.Valor || item.valor || 0),
            category: item.Categoria || item.categoria || 'Outros',
            description: item.Descrição || item.descricao || item.description || 'Sem descrição',
            date: formattedDate
          };
        }).filter(expense => expense.amount > 0);
        
        setExpenses(formattedExpenses);
        setLastFetch(new Date());
        
        if (formattedExpenses.length > 0) {
          console.log(`${formattedExpenses.length} gastos carregados para o usuário: ${user?.email}`);
          console.log('Gastos processados:', formattedExpenses);
        } else {
          console.log('Nenhum gasto encontrado para o usuário:', user?.email);
        }
      } else {
        console.warn('Dados inválidos recebidos:', data);
        setExpenses([]);
        if (lastError) {
          throw lastError;
        }
      }
    } catch (error) {
      console.error('Erro ao buscar gastos:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      
      if (errorMessage.includes('404')) {
        setError('Webhook não encontrado (404). Verifique a URL do webhook no n8n.');
      } else if (errorMessage.includes('Failed to fetch')) {
        setError('Erro de conectividade. Verifique sua conexão com a internet.');
      } else if (errorMessage.includes('CORS')) {
        setError('Erro de CORS. Configure o webhook para aceitar requisições do domínio.');
      } else {
        setError(`Erro ao carregar dados: ${errorMessage}`);
      }
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
    
    const interval = setInterval(() => {
      fetchExpenses(false); 
    }, 30000);
    
    const handleFocus = () => {
      if (document.hidden === false) {
        fetchExpenses(false);
      }
    };
    
    const handleOnline = () => {
      fetchExpenses(false);
    };
    
    document.addEventListener('visibilitychange', handleFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, []); 

  const currentMonth = useMemo(() => {
    const now = new Date();
    return now.toISOString().slice(0, 7);
  }, []);

  const previousMonth = useMemo(() => {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return prev.toISOString().slice(0, 7);
  }, []);

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    
    switch (dateFilter) {
      case '7days':
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return expenses.filter(expense => new Date(expense.date) >= sevenDaysAgo);
      
      case 'currentMonth':
        return expenses.filter(expense => expense.date.startsWith(currentMonth));
      
      case 'lastMonth':
        return expenses.filter(expense => expense.date.startsWith(previousMonth));
      
      case '3months':
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        return expenses.filter(expense => new Date(expense.date) >= threeMonthsAgo);
      
      case '6months':
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        return expenses.filter(expense => new Date(expense.date) >= sixMonthsAgo);
      
      case 'year':
        const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        return expenses.filter(expense => new Date(expense.date) >= oneYearAgo);
      
      case 'all':
        return expenses;
      
      default:
        return expenses.filter(expense => expense.date.startsWith(currentMonth));
    }
  }, [expenses, dateFilter, currentMonth, previousMonth]);

  const currentMonthExpenses = useMemo(() => {
    return expenses.filter(expense => expense.date.startsWith(currentMonth));
  }, [expenses, currentMonth]);

  const previousMonthExpenses = useMemo(() => {
    return expenses.filter(expense => expense.date.startsWith(previousMonth));
  }, [expenses, previousMonth]);

  const totalFiltered = useMemo(() => {
    return filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  }, [filteredExpenses]);

  const totalCurrentMonth = useMemo(() => {
    return currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  }, [currentMonthExpenses]);

  const totalPreviousMonth = useMemo(() => {
    return previousMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  }, [previousMonthExpenses]);

  const monthlyComparison = useMemo(() => {
    const diff = totalCurrentMonth - totalPreviousMonth;
    const percentage = totalPreviousMonth > 0 ? ((diff / totalPreviousMonth) * 100) : 0;
    return { diff, percentage };
  }, [totalCurrentMonth, totalPreviousMonth]);

  const categoryData = useMemo(() => {
    const categoryTotals = filteredExpenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {} as Record<string, number>);

    return categories.map(category => ({
      name: category.name,
      value: categoryTotals[category.name] || 0,
      color: category.color,
    })).filter(item => item.value > 0);
  }, [filteredExpenses]);

  const chartData = useMemo(() => {
    const now = new Date();
    let dates: string[] = [];
    let format: string = '';

    switch (dateFilter) {
      case '7days':
        dates = Array.from({ length: 7 }, (_, i) => {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          return date.toISOString().split('T')[0];
        }).reverse();
        format = 'short';
        break;
      
      case 'currentMonth':
      case 'lastMonth':
        const targetMonth = dateFilter === 'currentMonth' ? currentMonth : previousMonth;
        const [year, month] = targetMonth.split('-').map(Number);
        const daysInMonth = new Date(year, month, 0).getDate();
        dates = Array.from({ length: daysInMonth }, (_, i) => {
          return `${year}-${month.toString().padStart(2, '0')}-${(i + 1).toString().padStart(2, '0')}`;
        });
        format = 'short';
        break;
      
      case '3months':
      case '6months':
      case 'year':
        const monthsBack = dateFilter === '3months' ? 3 : dateFilter === '6months' ? 6 : 12;
        dates = Array.from({ length: monthsBack }, (_, i) => {
          const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
          return date.toISOString().slice(0, 7);
        }).reverse();
        format = 'month';
        break;
      
      case 'all':
        const allDates = filteredExpenses.map(e => e.date);
        const uniqueMonths = [...new Set(allDates.map(d => d.slice(0, 7)))].sort();
        dates = uniqueMonths;
        format = 'month';
        break;
    }

    return dates.map(date => {
      let dayExpenses: Expense[] = [];
      let displayDate = '';

      if (format === 'short') {
        dayExpenses = filteredExpenses.filter(expense => expense.date === date);
        displayDate = new Date(date).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
      } else {
        dayExpenses = filteredExpenses.filter(expense => expense.date.startsWith(date));
        const [year, month] = date.split('-');
        displayDate = new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      }

      const total = dayExpenses.reduce((sum, expense) => sum + expense.amount, 0);
      return {
        date: displayDate,
        total
      };
    }).filter(item => item.total > 0);
  }, [filteredExpenses, dateFilter, currentMonth, previousMonth]);

  const handleAddExpense = async () => {
    if (!newExpense.amount || !newExpense.category || !newExpense.description) return;

    try {
      setLoading(true);
      
      const expenseData = {
        Email: user?.email,
        Valor: parseFloat(newExpense.amount),
        Categoria: newExpense.category,
        Descrição: newExpense.description,
        Data: format(newExpense.date, 'yyyy-MM-dd')
      };

      console.log('Enviando novo gasto:', expenseData);

      const response = await fetch('COLOCAR-WEBHOOK-AQUI', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(expenseData)
      });

      if (response.ok) {
        console.log('Gasto adicionado com sucesso!');
        await fetchExpenses();
        setNewExpense({ amount: '', category: '', description: '', date: new Date() });
        setIsDialogOpen(false);
      } else {
        throw new Error('Erro ao salvar gasto');
      }
    } catch (error) {
      console.error('Erro ao adicionar gasto:', error);
      setError('Erro ao adicionar gasto. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <img src="/logo.png" alt="Econote Logo" className="h-20 w-auto" />
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <ThemeToggle />
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg flex-shrink-0">
                <Plus className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Adicionar Gasto</span>
                <span className="sm:hidden">Gasto</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Novo Gasto</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="amount">Valor</Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="0,00"
                    value={newExpense.amount}
                    onChange={(e) => setNewExpense(prev => ({ ...prev, amount: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="category">Categoria</Label>
                  <Select value={newExpense.category} onValueChange={(value) => setNewExpense(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category.name} value={category.name}>
                          <span className="flex items-center gap-2">
                            {category.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Input
                    id="description"
                    placeholder="Descreva o gasto"
                    value={newExpense.description}
                    onChange={(e) => setNewExpense(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="date">Data do Gasto</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !newExpense.date && "text-gray-500"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {newExpense.date ? format(newExpense.date, "dd/MM/yyyy") : <span>Selecionar data</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={newExpense.date}
                        onSelect={(date) => setNewExpense(prev => ({ ...prev, date: date || new Date() }))}
                        initialFocus
                        className="p-3"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <Button 
                  onClick={handleAddExpense} 
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" 
                  disabled={loading}
                >
                  {loading ? 'Salvando...' : 'Adicionar Gasto'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2 flex-shrink-0">
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">{user?.name}</span>
                <ChevronDown className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => window.location.href = '/profile'} className="gap-2">
                <User className="w-4 h-4" />
                Perfil
              </DropdownMenuItem>
              <DropdownMenuItem onClick={logout} className="gap-2">
                <LogOut className="w-4 h-4" />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-red-600 text-sm font-medium">Problema de Conexão</p>
              <p className="text-red-600 text-sm mt-1">{error}</p>
              
              {error.includes('404') && (
                <div className="mt-3 p-3 bg-red-100 rounded border border-red-200">
                  <p className="text-red-700 text-xs font-medium">Possíveis soluções:</p>
                  <ul className="text-red-600 text-xs mt-1 space-y-1">
                    <li>• Verifique se o webhook está ativo no n8n</li>
                    <li>• Confirme se a URL do webhook está correta</li>
                    <li>• Teste o webhook diretamente no navegador</li>
                    <li>• Verifique se há mudanças na configuração do n8n</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => fetchExpenses()}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              Tentar Novamente
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setError(null)}
              className="text-gray-600"
            >
              Fechar
            </Button>
          </div>
        </div>
      )}

      {loading && expenses.length === 0 && (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600 mr-2" />
          <span className="text-gray-600">Carregando dados do Google Sheets...</span>
        </div>
      )}

      <div className="flex gap-2 flex-wrap justify-end">
        <Select value={dateFilter} onValueChange={(value: any) => setDateFilter(value)}>
          <SelectTrigger className="w-48">
        <SelectValue />
          </SelectTrigger>
          <SelectContent>
        <SelectItem value="7days">Últimos 7 dias</SelectItem>
        <SelectItem value="currentMonth">Mês atual</SelectItem>
        <SelectItem value="lastMonth">Mês anterior</SelectItem>
        <SelectItem value="3months">Últimos 3 meses</SelectItem>
        <SelectItem value="6months">Últimos 6 meses</SelectItem>
        <SelectItem value="year">Último ano</SelectItem>
        <SelectItem value="all">Todo o histórico</SelectItem>
          </SelectContent>
        </Select>
        <Button 
          variant="outline" 
          onClick={() => setShowHistory(!showHistory)}
          className="gap-2"
        >
          {showHistory ? 'Ocultar Histórico' : 'Ver Histórico Completo'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="relative overflow-hidden border shadow-lg bg-primary text-primary-foreground dark:bg-primary/90">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-primary-foreground/80 text-sm font-medium">
                  {dateFilter === '7days' ? 'Últimos 7 dias' : 
                   dateFilter === 'currentMonth' ? 'Mês Atual' :
                   dateFilter === 'lastMonth' ? 'Mês Anterior' :
                   dateFilter === '3months' ? 'Últimos 3 meses' :
                   dateFilter === '6months' ? 'Últimos 6 meses' :
                   dateFilter === 'year' ? 'Último ano' : 'Total Geral'}
                </p>
                <div className="text-3xl font-bold">
                  R$ {totalFiltered.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="flex items-center gap-1 text-sm">
                  {monthlyComparison.percentage > 0 ? (
                    <>
                      <ArrowUpRight className="w-4 h-4 text-red-300" />
                      <span className="text-red-300">+{monthlyComparison.percentage.toFixed(1)}%</span>
                    </>
                  ) : monthlyComparison.percentage < 0 ? (
                    <>
                      <ArrowDownRight className="w-4 h-4 text-green-300" />
                      <span className="text-green-300">{monthlyComparison.percentage.toFixed(1)}%</span>
                    </>
                  ) : (
                    <span className="text-primary-foreground/60">Sem alteração</span>
                  )}
                  <span className="text-primary-foreground/60 ml-1">vs mês anterior</span>
                </div>
              </div>
              <div className="bg-primary-foreground/20 p-3 rounded-full">
                <Wallet className="w-8 h-8" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm font-medium">Número de Gastos</p>
                <div className="text-2xl font-bold text-foreground">
                  {filteredExpenses.length}
                </div>
                <p className="text-sm text-muted-foreground">transações no período</p>
              </div>
              <div className="bg-success/10 p-3 rounded-full">
                <DollarSign className="w-6 h-6 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm font-medium">Média por Gasto</p>
                <div className="text-2xl font-bold text-foreground">
                  R$ {filteredExpenses.length > 0 
                    ? (totalFiltered / filteredExpenses.length).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                    : '0,00'
                  }
                </div>
                <p className="text-sm text-muted-foreground">valor médio</p>
              </div>
              <div className="bg-accent/10 p-3 rounded-full">
                <TrendingUp className="w-6 h-6 text-accent-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              </div>
              Gastos por Categoria
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-6">
            {categoryData.length > 0 ? (
              <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
                <div className="h-64 sm:h-72 lg:h-80 flex-1 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius="35%"
                      outerRadius="75%"
                      paddingAngle={3}
                      dataKey="value"
                      >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                      </Pie>
                      <Tooltip 
                      formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Valor']}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--background))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Legenda */}
                <div className="w-full lg:w-40 flex-shrink-0">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2 lg:gap-3">
                    {categoryData.map((item, index) => (
                      <div key={index} className="flex items-center gap-2 p-2 lg:p-0">
                        <div 
                          className="w-3 h-3 rounded-full flex-shrink-0" 
                          style={{ backgroundColor: item.color }}
                        />
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm text-foreground font-medium block truncate">
                            {item.name}
                          </span>
                          <span className="text-xs text-muted-foreground block lg:hidden">
                            R$ {item.value.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                
                </div>
              </div>
            ) : (
              <div className="h-64 sm:h-72 lg:h-80 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <p className="text-base font-medium mb-2">Nenhum gasto encontrado</p>
                  <p className="text-sm">Adicione alguns gastos para ver os gráficos</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-lg border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <div className="w-8 h-8 bg-success rounded-lg flex items-center justify-center">
              </div>
              {dateFilter === '7days' ? 'Últimos 7 dias' : 
               dateFilter === 'currentMonth' ? 'Dias do mês atual' :
               dateFilter === 'lastMonth' ? 'Dias do mês anterior' :
               dateFilter === '3months' ? 'Últimos 3 meses' :
               dateFilter === '6months' ? 'Últimos 6 meses' :
               dateFilter === 'year' ? 'Último ano' : 'Todo o período'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickFormatter={(value) => `R$ ${value}`}
                  />
                  <Tooltip 
                    formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Gasto']}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      color: 'hsl(var(--foreground))'
                    }}
                  />
                  <Bar 
                    dataKey="total" 
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-lg border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground text-sm font-bold">R$</span>
            </div>
            Gastos do Período
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredExpenses.slice(0, 5).map(expense => {
              const category = categories.find(cat => cat.name === expense.category);
              return (
                <div key={expense.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-medium text-foreground">{expense.description}</p>
                      <p className="text-sm text-muted-foreground">{expense.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-destructive">
                      -R$ {expense.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(expense.date).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>
              );
            })}
            {filteredExpenses.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>Nenhum gasto encontrado para este período.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {showHistory && (
        <Card className="shadow-lg border">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-foreground">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-success rounded-lg flex items-center justify-center">
                  <span className="text-success-foreground text-sm font-bold">R$</span>
                </div>
                Histórico Completo
              </div>
              <Badge variant="secondary">{expenses.length} transações</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {expenses.length > 0 ? (
                expenses
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map(expense => {
                    const category = categories.find(cat => cat.name === expense.category);
                    return (
                      <div key={expense.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-4 h-4 rounded-full flex-shrink-0" 
                            style={{ backgroundColor: category?.color || '#64748b' }}
                          />
                          <div>
                            <p className="font-medium text-foreground">{expense.description}</p>
                            <p className="text-sm text-muted-foreground">{expense.category}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-destructive">
                            -R$ {expense.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(expense.date).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                    );
                  })
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Nenhum gasto registrado ainda.</p>
                  <p className="text-xs mt-1">Adicione alguns gastos para ver seu histórico aqui.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      
      <ChatBot />
    </div>
  );
}