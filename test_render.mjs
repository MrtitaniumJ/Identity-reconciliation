const baseUrl = "https://identity-reconciliation-g8l8.onrender.com";

async function testIdentify(email, phoneNumber, label) {
    console.log(`\n--- Testing ${label} ---`);
    const payload = {};
    if (email) payload.email = email;
    if (phoneNumber) payload.phoneNumber = phoneNumber;

    console.log("Payload:", payload);

    try {
        const res = await fetch(`${baseUrl}/identify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        console.log(`Status: ${res.status}`);
        console.dir(data, { depth: null });
    } catch (err) {
        console.error("Error:", err.message);
    }
}

async function runTests() {
    // Generate unique values so tests are isolated for each run
    const nonce = Date.now().toString().slice(-4);

    // 1. Create a new primary contact
    await testIdentify(`alice_${nonce}@example.com`, `111${nonce}`, "Scenario 1: New Contact (alice)");

    // 2. Create a secondary contact (same phone, different email)
    await testIdentify(`alice_new_${nonce}@example.com`, `111${nonce}`, "Scenario 2: Adding New Email (alice => alice_new)");

    // 3. Create another independent primary contact
    await testIdentify(`bob_${nonce}@example.com`, `222${nonce}`, "Scenario 3: Independent Primary Contact (bob)");

    // 4. Merge them (Alice's old email + Bob's phone)
    await testIdentify(`alice_${nonce}@example.com`, `222${nonce}`, "Scenario 4: Merging Alice and Bob clusters");
}

runTests();
