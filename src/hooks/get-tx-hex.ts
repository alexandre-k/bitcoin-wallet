import { useEffect } from 'react';
import { useDispatch } from 'react-redux';

import { setUTxHexs } from '@/store/features/walletSlice';
import { fetchTransactionHex } from '@/store/services/query';

export const useFetchTransactionHexes = (txIds: string[]): void => {
  const dispatch = useDispatch();
  // Re-run when the set of txids changes, not on every render.
  const key = Array.from(new Set(txIds)).sort().join(',');

  useEffect(() => {
    const ids = key ? key.split(',') : [];
    if (!ids.length) return;

    Promise.all(ids.map((txId) => fetchTransactionHex(txId)))
      .then((results) => {
        results.forEach((hex, index) => {
          if (hex) {
            dispatch(setUTxHexs({ [ids[index]]: hex }));
          }
        });
      })
      .catch((err) => console.error('Failed to fetch transaction hexes.', err));
  }, [dispatch, key]);
};
