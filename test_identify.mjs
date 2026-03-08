import fs from 'fs';
const testAPI = async () => {
    try {
        const response = await fetch("http://localhost:3000/identify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "george@hillvalley.edu", phoneNumber: "123456" })
        });
        const data = await response.json();
        fs.writeFileSync('res.json', JSON.stringify({ status: response.status, data }, null, 2));
    } catch (err) {
        fs.writeFileSync('res.json', JSON.stringify({ error: err.toString() }));
    }
};
await testAPI();
