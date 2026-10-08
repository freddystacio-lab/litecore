import { SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { CustomFieldDefinitionsAdmin } from './custom-fields-ui';

export function CustomFieldsPage() {
  const auth = useAuth();
  const token = auth.session?.accessToken;
  const canEdit = auth.session?.user.role === 'ADMIN';

  return (
    <div className="resource-page">
      <section className="page-heading">
        <div>
          <p>Administracion</p>
          <h1>Campos personalizados</h1>
        </div>
        <span className="page-heading__icon" aria-hidden="true">
          <SlidersHorizontal size={20} />
        </span>
      </section>

      <CustomFieldDefinitionsAdmin canEdit={canEdit} token={token} />
    </div>
  );
}
