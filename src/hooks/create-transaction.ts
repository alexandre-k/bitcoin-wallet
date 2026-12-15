import ecc from '@bitcoinerlab/secp256k1';
import * as bitcoin from 'bitcoinjs-lib';
import ECPairFactory from 'ecpair';

import { UTransactionI } from '@/store/models/state-machine.types';
import { SATOSHY } from '@/store/services/query';

interface SendTransactionProps {
  myAddress: string;
  recipientAddress: string;
  sendAmount: number;
  privateKey: string | null;
  utxos: UTransactionI[] | undefined;
  uTxHexs: Record<string, string>;
}

type createTransactionFunction = (
  props: SendTransactionProps
) => Promise<{ rawTx: string; sentAmount: number }>;

const TESTNET = bitcoin.networks.testnet;

// Fee in sat/vbyte. The wallet's addresses are P2PKH, so a transaction's size is
// about 10 vbytes + 148 per input + 34 per output.
export const FEE_RATE = 2;
const DUST = 546;

const estimateFee = (inputs: number, outputs: number) =>
  (10 + 148 * inputs + 34 * outputs) * FEE_RATE;

export const createTransaction: createTransactionFunction = async ({
  myAddress,
  privateKey,
  recipientAddress,
  sendAmount,
  utxos,
  uTxHexs,
}) => {
  if (!privateKey || !utxos || utxos.length === 0 || !recipientAddress) {
    throw new Error('Missing or invalid parameters.');
  }

  const keyPair = ECPairFactory(ecc).fromWIF(privateKey, TESTNET);
  const psbt = new bitcoin.Psbt({ network: TESTNET });

  let totalUtxoValue = 0;

  // Spend only this address's unspent outputs, each at its own output index (vout).
  utxos.forEach((utxo) => {
    const rawTxHex = uTxHexs[utxo.txid];
    if (!rawTxHex) {
      throw new Error('Transaction data is still loading, please try again.');
    }

    psbt.addInput({
      hash: utxo.txid,
      index: utxo.vout,
      nonWitnessUtxo: Buffer.from(rawTxHex, 'hex'),
    });
    totalUtxoValue += utxo.value;
  });

  // avoid situations with 60000.0000000001 sats
  const amountSats = Math.round(sendAmount * SATOSHY);

  let fee = estimateFee(utxos.length, 2);
  let changeValue = totalUtxoValue - amountSats - fee;

  // Change too small to be worth an output: leave it to the miner.
  if (changeValue < DUST) {
    fee = totalUtxoValue - amountSats;
    changeValue = 0;
  }

  if (fee < estimateFee(utxos.length, 1)) {
    throw new Error('Insufficient funds to cover the amount and the network fee.');
  }

  psbt.addOutput({
    address: recipientAddress,
    value: amountSats,
  });

  if (changeValue > 0) {
    psbt.addOutput({
      address: myAddress,
      value: changeValue,
    });
  }

  psbt.signAllInputs(keyPair);
  psbt.finalizeAllInputs();

  const rawTx = psbt.extractTransaction().toHex();

  const sentAmount = (amountSats + fee) / SATOSHY;

  return { rawTx, sentAmount };
};
