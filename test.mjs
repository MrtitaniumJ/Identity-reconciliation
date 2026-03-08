const testAPI = async () => {
    try {
        const response = await fetch("http://localhost:3000/identify", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: "lorraine@hillvalley.edu",
                phoneNumber: "123456"
            })
        });
        const data = await response.json();
        console.log("Status:", response.status);
        console.dir(data, { depth: null });
    } catch (err) {
        console.error("Fetch failed:", err);
    }
};

await testAPI();
