import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, User, Mail, Lock, Check, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';

const Profile = () => {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState<'name' | 'email' | 'password' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const loadProfile = async (emailToUse?: string) => {
    try {
      console.log(' Carregando perfil...');
      
    
      const userEmail = emailToUse || user?.email;
      
      if (!userEmail) {
        console.log(' Email do usuário não encontrado');
        return;
      }

      console.log(' Usando email:', userEmail);

      const timestamp = new Date().getTime();
      const res = await fetch(`COLOCAR-WEBHOOK-AQUI`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: userEmail
        })
      });
      
      const data = await res.json();

      const newUserData = {
        id: data.id || user?.id || 1,
        name: data.name,
        email: data.email
      };

      setUser(newUserData);

      setFormData(prev => {
        const newFormData = {
          ...prev,
          name: data.name,
          email: data.email
        };
        return newFormData;
      });

    } catch (err) {
      console.error('Erro ao carregar perfil:', err);
    }
  };

  useEffect(() => {
    console.log('Debug - User atual:', user);
    console.log('Debug - User email:', user?.email);

    if (user?.email) {
      loadProfile();
    } else {
      console.log('Usuário não logado, redirecionando...');
    }
  }, [user]);
  const handleUpdateProfile = async (field: 'name' | 'email' | 'password') => {
    if (field === 'password' && formData.newPassword !== formData.confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        'COLOCAR-WEBHOOK-AQUI',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            emailAnterior: user?.email,
            emailAtual: field === 'email' ? formData.email : user?.email,
            name: formData.name || user?.name,
            password: field === 'password' ? formData.newPassword : undefined,
            currentPassword: field === 'password' ? formData.currentPassword : undefined
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
        console.log(' Atualização bem-sucedida, recarregando dados...');
        
        toast({
          title: "Perfil atualizado!",
          description: `${
            field === 'name'
              ? 'Nome'
              : field === 'email'
              ? 'Email'
              : 'Senha'
          } atualizado com sucesso`,
        });

        await loadProfile(user?.email); 
        
        setIsEditing(null);
        if (field === 'password') {
          setFormData(prev => ({
            ...prev,
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          }));
        }
      } else {
        toast({
          title: "Erro",
          description: data.message || "Erro ao atualizar perfil",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erro de conexão",
        description: "Não foi possível conectar ao servidor",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(null);
    setFormData(prev => ({
      ...prev,
      name: user?.name || '',
      email: user?.email || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => navigate('/')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Dashboard
          </Button>
          <Button
            variant="destructive"
            onClick={logout}
            className="flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Meu Perfil
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Nome
              </Label>
              {isEditing === 'name' ? (
                <div className="flex gap-2">
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Seu nome"
                  />
                  <Button
                    size="sm"
                    onClick={() => handleUpdateProfile('name')}
                    disabled={isLoading || !formData.name.trim()}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCancel}
                  >
                    Cancelar
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 border rounded-md">
                  <span>{user?.name}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsEditing('name')}
                  >
                    Editar
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </Label>
              {isEditing === 'email' ? (
                <div className="flex gap-2">
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Seu email"
                  />
                  <Button
                    size="sm"
                    onClick={() => handleUpdateProfile('email')}
                    disabled={isLoading || !formData.email.trim()}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCancel}
                  >
                    Cancelar
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 border rounded-md">
                  <span>{user?.email}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsEditing('email')}
                  >
                    Editar
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Senha
              </Label>
              {isEditing === 'password' ? (
                <div className="space-y-3">
                  <Input
                    type="password"
                    placeholder="Senha atual"
                    value={formData.currentPassword}
                    onChange={(e) => setFormData(prev => ({ ...prev, currentPassword: e.target.value }))}
                  />
                  <Input
                    type="password"
                    placeholder="Nova senha"
                    value={formData.newPassword}
                    onChange={(e) => setFormData(prev => ({ ...prev, newPassword: e.target.value }))}
                  />
                  <Input
                    type="password"
                    placeholder="Confirmar nova senha"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleUpdateProfile('password')}
                      disabled={isLoading || !formData.currentPassword || !formData.newPassword || !formData.confirmPassword}
                    >
                      <Check className="h-4 w-4 mr-2" />
                      Alterar Senha
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleCancel}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 border rounded-md">
                  <span>••••••••</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsEditing('password')}
                  >
                    Alterar
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;