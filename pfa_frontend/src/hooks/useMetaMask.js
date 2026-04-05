// src/hooks/useMetaMask.js
import { useState, useEffect } from 'react';
import { ethers } from 'ethers';

export const useMetaMask = () => {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [chainId, setChainId] = useState(null);

  useEffect(() => {
    checkIfWalletIsConnected();
    
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      setAccount(null);
      setIsConnected(false);
      console.log("🔴 MetaMask disconnected");
    } else {
      setAccount(accounts[0]);
      console.log("🔄 Account changed:", accounts[0]);
    }
  };

  const handleChainChanged = (chainId) => {
    console.log("🔄 Chain changed:", chainId);
    window.location.reload();
  };

  const checkIfWalletIsConnected = async () => {
    try {
      if (!window.ethereum) {
        console.warn("⚠️ MetaMask not installed");
        return;
      }

      const accounts = await window.ethereum.request({ 
        method: 'eth_accounts' 
      });
      
      if (accounts.length > 0) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const network = await provider.getNetwork();
        
        setAccount(accounts[0]);
        setProvider(provider);
        setSigner(signer);
        setChainId(network.chainId.toString());
        setIsConnected(true);
        
        console.log("✅ MetaMask already connected:", accounts[0]);
      }
    } catch (error) {
      console.error("❌ Error checking wallet:", error);
    }
  };

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert("Please install MetaMask to use this feature!");
        window.open('https://metamask.io/download/', '_blank');
        return null;
      }

      const accounts = await window.ethereum.request({ 
        method: 'eth_requestAccounts' 
      });
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();
      
      setAccount(accounts[0]);
      setProvider(provider);
      setSigner(signer);
      setChainId(network.chainId.toString());
      setIsConnected(true);

      console.log("✅ MetaMask connected:", accounts[0]);
      console.log("🔗 Network:", network.chainId.toString());
      
      return accounts[0];
    } catch (error) {
      console.error("❌ Error connecting wallet:", error);
      if (error.code === 4001) {
        alert("Connection rejected. Please approve MetaMask connection.");
      }
      throw error;
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setIsConnected(false);
    setChainId(null);
    console.log("🔴 Wallet disconnected");
  };

  return {
    account,
    provider,
    signer,
    isConnected,
    chainId,
    connectWallet,
    disconnectWallet
  };
};