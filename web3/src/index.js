import Web3 from "web3";


// Connect to Ethereum (Sepolia testnet)
const web3 = new Web3(
  "https://sepolia.infura.io/v3/b2e8cc75e6af43d9a0dc511b7ade8f3e"
);

// ================================
// 3. Add your TEST wallet (private key)
// ⚠️ Use ONLY a test wallet
// ⚠️ Never use a real wallet private key
// ================================
const account = web3.eth.accounts.privateKeyToAccount(
  "0xc406d62b0c1227e0a6369988bcf306f0df8c493b56a480db95169da2f0cf1bf3"
);

// Add wallet to web3 so it can sign transactions
web3.eth.accounts.wallet.add(account);

// Optional: check wallet address
console.log("Wallet address:", account.address);

// ================================
// 4. Contract ABI (how JS talks to the contract)
// ================================
const abi = [
  {
    "name": "getValue",
    "type": "function",
    "inputs": [],
    "outputs": [
      { "type": "uint256" }
    ]
  },
  {
    "name": "setValue",
    "type": "function",
    "inputs": [
      { "name": "_value", "type": "uint256" }
    ],
    "outputs": []
  }
];

// ================================
// 5. Contract address (deployed on Sepolia)
// Replace with YOUR contract address
// ================================
const contractAddress = "0x1B357271deE51e9aca9ad9D1920bD5DE42696922";

// Create contract instance
const contract = new web3.eth.Contract(abi, contractAddress);

// ================================
// 6. Main function
// ================================
async function main() {
  try {
    // ----------------------------
    // READ from contract (no gas)
    // ----------------------------
    const value = await contract.methods.getValue().call();
    console.log("Current stored value:", value);

    // ----------------------------
    // WRITE to contract (costs gas)
    // ----------------------------
    const tx = await contract.methods.setValue(42).send({
      from: account.address,
      gas: 200000
    });

    console.log("Transaction hash:", tx.transactionHash);
  } catch (error) {
    console.error("Error:", error);
  }
}

// ================================
// 7. Run the program
// ================================
main();