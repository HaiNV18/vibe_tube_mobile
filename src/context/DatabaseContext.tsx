import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { initDatabase } from '../database/database';

interface DatabaseContextValue {
  isReady: boolean;
  error: string | null;
  revision: number;
  notifyChange: () => void;
}

const DatabaseContext = createContext<DatabaseContextValue>({
  isReady: false,
  error: null,
  revision: 0,
  notifyChange: () => {},
});

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let mounted = true;
    initDatabase()
      .then(() => {
        if (mounted) setIsReady(true);
      })
      .catch((err) => {
        console.error('SQLite init failed:', err);
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Lỗi khởi tạo cơ sở dữ liệu');
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const notifyChange = useCallback(() => {
    setRevision((prev) => prev + 1);
  }, []);

  return (
    <DatabaseContext.Provider value={{ isReady, error, revision, notifyChange }}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase() {
  return useContext(DatabaseContext);
}
