import { useState, useEffect, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BudgetState,
  CategoryId,
  Expense,
  RecurringBill,
  SavingsGoal,
  UserPreferences,
} from '../types/budget';
import { SEED_BUDGET_STATE } from '../data/seedData';
import { DEFAULT_CATEGORY_BUDGETS } from '../data/categories';
import { getDefaultDateForMonth } from '../utils/formatters';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

const STORAGE_KEY = 'gharelu_saheli_pk_v2';

function loadLocalState(): BudgetState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_BUDGET_STATE;
    const parsed = JSON.parse(raw) as Partial<BudgetState>;
    return {
      preferences: {
        ...SEED_BUDGET_STATE.preferences,
        ...(parsed.preferences ?? {}),
      },
      expenses: Array.isArray(parsed.expenses)
        ? parsed.expenses
        : SEED_BUDGET_STATE.expenses,
      categoryBudgets: {
        ...DEFAULT_CATEGORY_BUDGETS,
        ...(parsed.categoryBudgets ?? {}),
      },
      recurringBills: Array.isArray(parsed.recurringBills)
        ? parsed.recurringBills
        : SEED_BUDGET_STATE.recurringBills,
      savingsGoals: Array.isArray(parsed.savingsGoals)
        ? parsed.savingsGoals
        : SEED_BUDGET_STATE.savingsGoals,
      reflections: parsed.reflections ?? SEED_BUDGET_STATE.reflections,
    };
  } catch {
    return SEED_BUDGET_STATE;
  }
}

function sanitizeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

export function useBudgetStore() {
  const [state, setState] = useState<BudgetState>(loadLocalState);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [syncError, setSyncError] = useState('');

  // Keep local backup updated for instant offline/guest responsiveness
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Initialize & subscribe to Firestore when authenticated & verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    const uid = user.uid;
    let active = true;
    const unsubscribers: (() => void)[] = [];

    const setupCloudSync = async () => {
      const userPath = `users/${uid}`;
      const userDocRef = doc(db, 'users', uid);

      try {
        const snap = await getDoc(userDocRef);
        if (!active) return;

        if (!snap.exists()) {
          // Bootstrap profile & seed initial records atomically in Firestore
          const localSeed = loadLocalState();
          const batch = writeBatch(db);
          const displayName = (
            user.displayName?.trim() || localSeed.preferences.ownerName
          ).slice(0, 80);

          batch.set(userDocRef, {
            ownerId: uid,
            ownerName: displayName,
            householdName: localSeed.preferences.householdName.slice(0, 100),
            currency: localSeed.preferences.currency,
            language: localSeed.preferences.language,
            monthlyBudget: Math.max(0, Math.round(localSeed.preferences.monthlyBudget)),
            categoryBudgets: localSeed.categoryBudgets,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          for (const exp of localSeed.expenses.slice(0, 40)) {
            const expId = sanitizeId(exp.id);
            const expRef = doc(db, 'users', uid, 'expenses', expId);
            const payload: Record<string, unknown> = {
              ownerId: uid,
              date: exp.date,
              title: exp.title.slice(0, 140),
              amount: Math.max(1, Math.round(exp.amount)),
              category: exp.category,
              paymentMethod: exp.paymentMethod,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (exp.note && exp.note.trim()) {
              payload.note = exp.note.trim().slice(0, 240);
            }
            batch.set(expRef, payload);
          }

          for (const bill of localSeed.recurringBills.slice(0, 25)) {
            const billId = sanitizeId(bill.id);
            const billRef = doc(db, 'users', uid, 'bills', billId);
            batch.set(billRef, {
              ownerId: uid,
              name: bill.name.slice(0, 100),
              category: bill.category,
              amount: Math.max(1, Math.round(bill.amount)),
              dueDay: Math.min(31, Math.max(1, Math.round(bill.dueDay))),
              paymentMethod: bill.paymentMethod,
              paidMonths: bill.paidMonths ?? {},
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const goal of localSeed.savingsGoals.slice(0, 15)) {
            const goalId = sanitizeId(goal.id);
            const goalRef = doc(db, 'users', uid, 'goals', goalId);
            const gPayload: Record<string, unknown> = {
              ownerId: uid,
              name: goal.name.slice(0, 100),
              targetAmount: Math.max(1, Math.round(goal.targetAmount)),
              savedAmount: Math.max(0, Math.round(goal.savedAmount)),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (goal.note && goal.note.trim()) {
              gPayload.note = goal.note.trim().slice(0, 200);
            }
            batch.set(goalRef, gPayload);
          }

          for (const [monthKey, text] of Object.entries(localSeed.reflections)) {
            if (/^\d{4}-\d{2}$/.test(monthKey) && text.trim()) {
              const refRef = doc(db, 'users', uid, 'reflections', monthKey);
              batch.set(refRef, {
                ownerId: uid,
                monthKey,
                text: text.slice(0, 2000),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }

          await batch.commit();
        }
      } catch (err) {
        setSyncError('Unable to sync with cloud database.');
        try {
          handleFirestoreError(err, OperationType.WRITE, userPath);
        } catch {
          return;
        }
      }

      if (!active) return;

      // Subscribe to user profile document
      unsubscribers.push(
        onSnapshot(
          userDocRef,
          (docSnap) => {
            if (!docSnap.exists()) return;
            const d = docSnap.data();
            setState((prev) => ({
              ...prev,
              preferences: {
                ownerName: String(d.ownerName ?? prev.preferences.ownerName),
                householdName: String(
                  d.householdName ?? prev.preferences.householdName
                ),
                currency: d.currency ?? prev.preferences.currency,
                language: d.language ?? prev.preferences.language,
                monthlyBudget: Number(
                  d.monthlyBudget ?? prev.preferences.monthlyBudget
                ),
              },
              categoryBudgets: {
                ...DEFAULT_CATEGORY_BUDGETS,
                ...(d.categoryBudgets ?? {}),
              },
            }));
          },
          (error) => {
            setSyncError('Cloud profile sync interrupted.');
            try {
              handleFirestoreError(error, OperationType.GET, userPath);
            } catch {
              // logged by handleFirestoreError
            }
          }
        )
      );

      // Subscribe to expenses subcollection (explicit ownerId filter per Pillar 8)
      const expensesPath = `users/${uid}/expenses`;
      const expensesQuery = query(
        collection(db, 'users', uid, 'expenses'),
        where('ownerId', '==', uid)
      );
      unsubscribers.push(
        onSnapshot(
          expensesQuery,
          (snapshot) => {
            const list: Expense[] = snapshot.docs.map((docSnap) => {
              const d = docSnap.data();
              const createdIso =
                d.createdAt && typeof d.createdAt.toDate === 'function'
                  ? d.createdAt.toDate().toISOString()
                  : new Date().toISOString();
              return {
                id: docSnap.id,
                date: String(d.date ?? ''),
                title: String(d.title ?? ''),
                amount: Number(d.amount ?? 0),
                category: d.category,
                paymentMethod: d.paymentMethod,
                note: typeof d.note === 'string' ? d.note : undefined,
                createdAt: createdIso,
              };
            });
            setState((prev) => ({ ...prev, expenses: list }));
          },
          (error) => {
            setSyncError('Cloud expenses sync interrupted.');
            try {
              handleFirestoreError(error, OperationType.LIST, expensesPath);
            } catch {
              // logged
            }
          }
        )
      );

      // Subscribe to bills subcollection
      const billsPath = `users/${uid}/bills`;
      const billsQuery = query(
        collection(db, 'users', uid, 'bills'),
        where('ownerId', '==', uid)
      );
      unsubscribers.push(
        onSnapshot(
          billsQuery,
          (snapshot) => {
            const list: RecurringBill[] = snapshot.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                name: String(d.name ?? ''),
                category: d.category,
                amount: Number(d.amount ?? 0),
                dueDay: Number(d.dueDay ?? 1),
                paymentMethod: d.paymentMethod,
                paidMonths: d.paidMonths ?? {},
              };
            });
            setState((prev) => ({ ...prev, recurringBills: list }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, billsPath);
            } catch {
              // logged
            }
          }
        )
      );

      // Subscribe to savings goals subcollection
      const goalsPath = `users/${uid}/goals`;
      const goalsQuery = query(
        collection(db, 'users', uid, 'goals'),
        where('ownerId', '==', uid)
      );
      unsubscribers.push(
        onSnapshot(
          goalsQuery,
          (snapshot) => {
            const list: SavingsGoal[] = snapshot.docs.map((docSnap) => {
              const d = docSnap.data();
              const updatedIso =
                d.updatedAt && typeof d.updatedAt.toDate === 'function'
                  ? d.updatedAt.toDate().toISOString().slice(0, 10)
                  : new Date().toISOString().slice(0, 10);
              return {
                id: docSnap.id,
                name: String(d.name ?? ''),
                targetAmount: Number(d.targetAmount ?? 0),
                savedAmount: Number(d.savedAmount ?? 0),
                note: typeof d.note === 'string' ? d.note : undefined,
                updatedAt: updatedIso,
              };
            });
            setState((prev) => ({ ...prev, savingsGoals: list }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, goalsPath);
            } catch {
              // logged
            }
          }
        )
      );

      // Subscribe to monthly reflections
      const reflectionsPath = `users/${uid}/reflections`;
      const reflectionsQuery = query(
        collection(db, 'users', uid, 'reflections'),
        where('ownerId', '==', uid)
      );
      unsubscribers.push(
        onSnapshot(
          reflectionsQuery,
          (snapshot) => {
            const map: Record<string, string> = {};
            for (const docSnap of snapshot.docs) {
              const d = docSnap.data();
              map[docSnap.id] = String(d.text ?? '');
            }
            setState((prev) => ({ ...prev, reflections: map }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, reflectionsPath);
            } catch {
              // logged
            }
          }
        )
      );
    };

    void setupCloudSync();

    return () => {
      active = false;
      for (const unsub of unsubscribers) unsub();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      setAuthError(msg);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    try {
      await signOut(auth);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-out failed.';
      setAuthError(msg);
    }
  }, []);

  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>) => {
      const id = sanitizeId(
        `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      );
      const cleanTitle = input.title.trim().slice(0, 140);
      const cleanAmount = Math.max(1, Math.min(100000000, Math.round(input.amount)));
      const cleanNote = input.note?.trim().slice(0, 240);

      const newExpense: Expense = {
        ...input,
        id,
        title: cleanTitle,
        amount: cleanAmount,
        note: cleanNote || undefined,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        expenses: [newExpense, ...prev.expenses],
      }));

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/expenses/${id}`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          date: newExpense.date,
          title: newExpense.title,
          amount: newExpense.amount,
          category: newExpense.category,
          paymentMethod: newExpense.paymentMethod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (newExpense.note) payload.note = newExpense.note;

        void setDoc(doc(db, 'users', user.uid, 'expenses', id), payload).catch(
          (err) => {
            try {
              handleFirestoreError(err, OperationType.CREATE, path);
            } catch {
              // logged
            }
          }
        );
      }

      return newExpense;
    },
    [user]
  );

  const updateExpense = useCallback(
    (id: string, updates: Omit<Expense, 'id' | 'createdAt'>) => {
      const cleanTitle = updates.title.trim().slice(0, 140);
      const cleanAmount = Math.max(
        1,
        Math.min(100000000, Math.round(updates.amount))
      );
      const cleanNote = updates.note?.trim().slice(0, 240);

      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === id
            ? {
                ...e,
                ...updates,
                title: cleanTitle,
                amount: cleanAmount,
                note: cleanNote || undefined,
              }
            : e
        ),
      }));

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/expenses/${id}`;
        const payload: Record<string, unknown> = {
          date: updates.date,
          title: cleanTitle,
          amount: cleanAmount,
          category: updates.category,
          paymentMethod: updates.paymentMethod,
          note: cleanNote ?? '',
          updatedAt: serverTimestamp(),
        };

        void updateDoc(doc(db, 'users', user.uid, 'expenses', id), payload).catch(
          (err) => {
            try {
              handleFirestoreError(err, OperationType.UPDATE, path);
            } catch {
              // logged
            }
          }
        );
      }
    },
    [user]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/expenses/${id}`;
        void deleteDoc(doc(db, 'users', user.uid, 'expenses', id)).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.DELETE, path);
          } catch {
            // logged
          }
        });
      }
    },
    [user]
  );

  const updateCategoryBudget = useCallback(
    (category: CategoryId, amount: number) => {
      const clamped = Math.max(0, Math.min(100000000, Math.round(amount)));
      setState((prev) => {
        const nextBudgets = {
          ...prev.categoryBudgets,
          [category]: clamped,
        };
        if (user && user.emailVerified) {
          const path = `users/${user.uid}`;
          void updateDoc(doc(db, 'users', user.uid), {
            categoryBudgets: nextBudgets,
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            try {
              handleFirestoreError(err, OperationType.UPDATE, path);
            } catch {
              // logged
            }
          });
        }
        return {
          ...prev,
          categoryBudgets: nextBudgets,
        };
      });
    },
    [user]
  );

  const updatePreferences = useCallback(
    (updates: Partial<UserPreferences>) => {
      setState((prev) => {
        const nextPrefs: UserPreferences = {
          ...prev.preferences,
          ...updates,
          ownerName: (updates.ownerName ?? prev.preferences.ownerName)
            .trim()
            .slice(0, 80) || 'آمنہ طارق',
          householdName:
            (updates.householdName ?? prev.preferences.householdName)
              .trim()
              .slice(0, 100) || 'طارق ہوم کھاتہ',
          monthlyBudget: Math.max(
            0,
            Math.min(
              100000000,
              Math.round(updates.monthlyBudget ?? prev.preferences.monthlyBudget)
            )
          ),
        };

        if (user && user.emailVerified) {
          const path = `users/${user.uid}`;
          void updateDoc(doc(db, 'users', user.uid), {
            ownerName: nextPrefs.ownerName,
            householdName: nextPrefs.householdName,
            currency: nextPrefs.currency,
            language: nextPrefs.language,
            monthlyBudget: nextPrefs.monthlyBudget,
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            try {
              handleFirestoreError(err, OperationType.UPDATE, path);
            } catch {
              // logged
            }
          });
        }

        return {
          ...prev,
          preferences: nextPrefs,
        };
      });
    },
    [user]
  );

  const updateReflection = useCallback(
    (monthKey: string, text: string) => {
      const cleanText = text.slice(0, 2000);
      setState((prev) => ({
        ...prev,
        reflections: {
          ...prev.reflections,
          [monthKey]: cleanText,
        },
      }));

      if (user && user.emailVerified && /^\d{4}-\d{2}$/.test(monthKey)) {
        const path = `users/${user.uid}/reflections/${monthKey}`;
        const refDoc = doc(db, 'users', user.uid, 'reflections', monthKey);
        void getDoc(refDoc)
          .then((snap) => {
            if (snap.exists()) {
              return updateDoc(refDoc, {
                text: cleanText,
                updatedAt: serverTimestamp(),
              });
            }
            return setDoc(refDoc, {
              ownerId: user.uid,
              monthKey,
              text: cleanText,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          })
          .catch((err) => {
            try {
              handleFirestoreError(err, OperationType.WRITE, path);
            } catch {
              // logged
            }
          });
      }
    },
    [user]
  );

  const addRecurringBill = useCallback(
    (bill: Omit<RecurringBill, 'id' | 'paidMonths'>) => {
      const id = sanitizeId(
        `bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      );
      const newBill: RecurringBill = {
        ...bill,
        id,
        name: bill.name.trim().slice(0, 100),
        amount: Math.max(1, Math.min(100000000, Math.round(bill.amount))),
        dueDay: Math.min(31, Math.max(1, Math.round(bill.dueDay))),
        paidMonths: {},
      };
      setState((prev) => ({
        ...prev,
        recurringBills: [...prev.recurringBills, newBill],
      }));

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/bills/${id}`;
        void setDoc(doc(db, 'users', user.uid, 'bills', id), {
          ownerId: user.uid,
          name: newBill.name,
          category: newBill.category,
          amount: newBill.amount,
          dueDay: newBill.dueDay,
          paymentMethod: newBill.paymentMethod,
          paidMonths: {},
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.CREATE, path);
          } catch {
            // logged
          }
        });
      }
    },
    [user]
  );

  const deleteRecurringBill = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        recurringBills: prev.recurringBills.filter((b) => b.id !== id),
      }));

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/bills/${id}`;
        void deleteDoc(doc(db, 'users', user.uid, 'bills', id)).catch((err) => {
          try {
            handleFirestoreError(err, OperationType.DELETE, path);
          } catch {
            // logged
          }
        });
      }
    },
    [user]
  );

  const toggleBillPaid = useCallback(
    (billId: string, monthKey: string, alsoLogExpense: boolean) => {
      setState((prev) => {
        const target = prev.recurringBills.find((b) => b.id === billId);
        if (!target) return prev;

        const existingRecord = target.paidMonths[monthKey];
        if (existingRecord) {
          const updatedPaidMonths = { ...target.paidMonths };
          delete updatedPaidMonths[monthKey];

          if (user && user.emailVerified) {
            const bPath = `users/${user.uid}/bills/${billId}`;
            void updateDoc(doc(db, 'users', user.uid, 'bills', billId), {
              paidMonths: updatedPaidMonths,
              updatedAt: serverTimestamp(),
            }).catch((err) => {
              try {
                handleFirestoreError(err, OperationType.UPDATE, bPath);
              } catch {
                // logged
              }
            });
            if (existingRecord.expenseId) {
              const ePath = `users/${user.uid}/expenses/${existingRecord.expenseId}`;
              void deleteDoc(
                doc(db, 'users', user.uid, 'expenses', existingRecord.expenseId)
              ).catch((err) => {
                try {
                  handleFirestoreError(err, OperationType.DELETE, ePath);
                } catch {
                  // logged
                }
              });
            }
          }

          return {
            ...prev,
            recurringBills: prev.recurringBills.map((b) =>
              b.id === billId ? { ...b, paidMonths: updatedPaidMonths } : b
            ),
            expenses: existingRecord.expenseId
              ? prev.expenses.filter((e) => e.id !== existingRecord.expenseId)
              : prev.expenses,
          };
        }

        const paidDate = getDefaultDateForMonth(monthKey);
        let createdExpense: Expense | null = null;
        if (alsoLogExpense) {
          const expId = sanitizeId(
            `exp-bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
          );
          createdExpense = {
            id: expId,
            date: paidDate,
            title: target.name,
            amount: target.amount,
            category: target.category,
            paymentMethod: target.paymentMethod,
            note: 'ماہانہ مقررہ بل چیک لسٹ سے درج',
            createdAt: new Date().toISOString(),
          };
        }

        const nextPaidMonths = {
          ...target.paidMonths,
          [monthKey]: {
            paidOn: paidDate,
            expenseId: createdExpense?.id,
          },
        };

        if (user && user.emailVerified) {
          const bPath = `users/${user.uid}/bills/${billId}`;
          void updateDoc(doc(db, 'users', user.uid, 'bills', billId), {
            paidMonths: nextPaidMonths,
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            try {
              handleFirestoreError(err, OperationType.UPDATE, bPath);
            } catch {
              // logged
            }
          });
          if (createdExpense) {
            const ePath = `users/${user.uid}/expenses/${createdExpense.id}`;
            void setDoc(
              doc(db, 'users', user.uid, 'expenses', createdExpense.id),
              {
                ownerId: user.uid,
                date: createdExpense.date,
                title: createdExpense.title.slice(0, 140),
                amount: createdExpense.amount,
                category: createdExpense.category,
                paymentMethod: createdExpense.paymentMethod,
                note: createdExpense.note,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }
            ).catch((err) => {
              try {
                handleFirestoreError(err, OperationType.CREATE, ePath);
              } catch {
                // logged
              }
            });
          }
        }

        return {
          ...prev,
          recurringBills: prev.recurringBills.map((b) =>
            b.id === billId ? { ...b, paidMonths: nextPaidMonths } : b
          ),
          expenses: createdExpense
            ? [createdExpense, ...prev.expenses]
            : prev.expenses,
        };
      });
    },
    [user]
  );

  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id' | 'updatedAt'>) => {
      const id = sanitizeId(
        `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      );
      const newGoal: SavingsGoal = {
        ...goal,
        id,
        name: goal.name.trim().slice(0, 100),
        targetAmount: Math.max(1, Math.min(100000000, Math.round(goal.targetAmount))),
        savedAmount: Math.max(0, Math.min(100000000, Math.round(goal.savedAmount))),
        note: goal.note?.trim().slice(0, 200) || undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        savingsGoals: [...prev.savingsGoals, newGoal],
      }));

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/goals/${id}`;
        const payload: Record<string, unknown> = {
          ownerId: user.uid,
          name: newGoal.name,
          targetAmount: newGoal.targetAmount,
          savedAmount: newGoal.savedAmount,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (newGoal.note) payload.note = newGoal.note;

        void setDoc(doc(db, 'users', user.uid, 'goals', id), payload).catch(
          (err) => {
            try {
              handleFirestoreError(err, OperationType.CREATE, path);
            } catch {
              // logged
            }
          }
        );
      }
    },
    [user]
  );

  const contributeToGoal = useCallback(
    (goalId: string, delta: number) => {
      setState((prev) => {
        const target = prev.savingsGoals.find((g) => g.id === goalId);
        if (!target) return prev;
        const nextSaved = Math.max(
          0,
          Math.min(100000000, Math.round(target.savedAmount + delta))
        );

        if (user && user.emailVerified) {
          const path = `users/${user.uid}/goals/${goalId}`;
          void updateDoc(doc(db, 'users', user.uid, 'goals', goalId), {
            savedAmount: nextSaved,
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            try {
              handleFirestoreError(err, OperationType.UPDATE, path);
            } catch {
              // logged
            }
          });
        }

        return {
          ...prev,
          savingsGoals: prev.savingsGoals.map((g) =>
            g.id === goalId
              ? {
                  ...g,
                  savedAmount: nextSaved,
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : g
          ),
        };
      });
    },
    [user]
  );

  const deleteSavingsGoal = useCallback(
    (goalId: string) => {
      setState((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== goalId),
      }));

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/goals/${goalId}`;
        void deleteDoc(doc(db, 'users', user.uid, 'goals', goalId)).catch(
          (err) => {
            try {
              handleFirestoreError(err, OperationType.DELETE, path);
            } catch {
              // logged
            }
          }
        );
      }
    },
    [user]
  );

  const clearAllExpenses = useCallback(() => {
    setState((prev) => {
      if (user && user.emailVerified) {
        const batch = writeBatch(db);
        for (const e of prev.expenses) {
          batch.delete(doc(db, 'users', user.uid, 'expenses', e.id));
        }
        for (const b of prev.recurringBills) {
          batch.update(doc(db, 'users', user.uid, 'bills', b.id), {
            paidMonths: {},
            updatedAt: serverTimestamp(),
          });
        }
        void batch.commit().catch((err) => {
          try {
            handleFirestoreError(
              err,
              OperationType.DELETE,
              `users/${user.uid}/expenses`
            );
          } catch {
            // logged
          }
        });
      }
      return {
        ...prev,
        expenses: [],
        recurringBills: prev.recurringBills.map((b) => ({
          ...b,
          paidMonths: {},
        })),
        reflections: {},
      };
    });
  }, [user]);

  const restoreSampleData = useCallback(() => {
    setState(SEED_BUDGET_STATE);
  }, []);

  const importBackupJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<BudgetState>;
      if (!parsed || !Array.isArray(parsed.expenses)) {
        return false;
      }
      setState({
        preferences: {
          ...SEED_BUDGET_STATE.preferences,
          ...(parsed.preferences ?? {}),
        },
        expenses: parsed.expenses,
        categoryBudgets: {
          ...DEFAULT_CATEGORY_BUDGETS,
          ...(parsed.categoryBudgets ?? {}),
        },
        recurringBills: Array.isArray(parsed.recurringBills)
          ? parsed.recurringBills
          : SEED_BUDGET_STATE.recurringBills,
        savingsGoals: Array.isArray(parsed.savingsGoals)
          ? parsed.savingsGoals
          : SEED_BUDGET_STATE.savingsGoals,
        reflections: parsed.reflections ?? {},
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    state,
    user,
    authReady,
    authError,
    syncError,
    signInWithGoogle,
    signOutUser,
    addExpense,
    updateExpense,
    deleteExpense,
    updateCategoryBudget,
    updatePreferences,
    updateReflection,
    addRecurringBill,
    deleteRecurringBill,
    toggleBillPaid,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
    clearAllExpenses,
    restoreSampleData,
    importBackupJson,
  };
}
