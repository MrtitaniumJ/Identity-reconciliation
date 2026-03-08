"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const prisma_1 = require("./generated/prisma");
const pg_1 = require("pg");
const adapter_pg_1 = require("@prisma/adapter-pg");
const app = (0, express_1.default)();
const pool = new pg_1.Pool({
    connectionString: process.env.DATABASE_URL,
});
const adapter = new adapter_pg_1.PrismaPg(pool);
const prisma = new prisma_1.PrismaClient({ adapter });
const PORT = process.env.PORT || 3000;
app.use((0, cors_1.default)());
app.use(express_1.default.json()); // Parses incoming JSON requests
// The main endpoint required by the task
app.post('/identify', async (req, res) => {
    try {
        const { email, phoneNumber } = req.body;
        const emailStr = email ? String(email) : undefined;
        const phoneStr = phoneNumber ? String(phoneNumber) : undefined;
        // Basic validatoin
        if (!emailStr && !phoneStr) {
            return res.status(400).json({ error: "Either email or phoneNumber is required." });
        }
        const matchConditions = [];
        if (emailStr)
            matchConditions.push({ email: emailStr });
        if (phoneStr)
            matchConditions.push({ phoneNumber: phoneStr });
        // Find immediately matching contacts
        const matchingContacts = await prisma.contact.findMany({
            where: {
                OR: matchConditions
            }
        });
        // If no matches found, create a new contact
        if (matchingContacts.length === 0) {
            const newContact = await prisma.contact.create({
                data: {
                    email: emailStr ?? null,
                    phoneNumber: phoneStr ?? null,
                    linkPrecedence: "primary"
                }
            });
            return res.status(200).json({
                contact: {
                    primaryContactId: newContact.id,
                    emails: newContact.email ? [newContact.email] : [],
                    phoneNumbers: newContact.phoneNumber ? [newContact.phoneNumber] : [],
                    secondaryContactIds: []
                }
            });
        }
        // Identify all root Primary IDs attached to matching contacts
        const primaryContactIds = new Set();
        for (const contact of matchingContacts) {
            if (contact.linkPrecedence === 'primary') {
                primaryContactIds.add(contact.id);
            }
            else if (contact.linkedId) {
                primaryContactIds.add(contact.linkedId);
            }
        }
        // Fetch the entire cluster of related contacts
        let allRelatedContacts = await prisma.contact.findMany({
            where: {
                OR: [
                    { id: { in: Array.from(primaryContactIds) } },
                    { linkedId: { in: Array.from(primaryContactIds) } }
                ]
            },
            orderBy: {
                createdAt: 'asc' // Sort by oldest first to reliably identify the primary
            }
        });
        // The oldest one is always going to be the root primary
        const oldestPrimary = allRelatedContacts[0];
        if (!oldestPrimary) {
            return res.status(500).json({ error: "No primary contact found" });
        }
        // Scenario 3: Merging Multiple Primaries
        // If the incoming request ties previously separate primary contacts together
        const otherPrimaries = allRelatedContacts.filter(c => c.id !== oldestPrimary.id && c.linkPrecedence === 'primary');
        if (otherPrimaries.length > 0) {
            const otherPrimaryIds = otherPrimaries.map(c => c.id);
            // Turn newer primaries into secondaries of the oldest primary
            await prisma.contact.updateMany({
                where: { id: { in: otherPrimaryIds } },
                data: {
                    linkPrecedence: 'secondary',
                    linkedId: oldestPrimary.id,
                    updatedAt: new Date()
                }
            });
            // Update any secondary contacts previously linked to those newer primaries
            await prisma.contact.updateMany({
                where: { linkedId: { in: otherPrimaryIds } },
                data: {
                    linkedId: oldestPrimary.id,
                    updatedAt: new Date()
                }
            });
            // Refresh the cluster list
            allRelatedContacts = await prisma.contact.findMany({
                where: {
                    OR: [
                        { id: oldestPrimary.id },
                        { linkedId: oldestPrimary.id }
                    ]
                },
                orderBy: { createdAt: 'asc' }
            });
        }
        // Scenario 2: Adding a new Secondary Contact
        // If the request brings a NEW piece of information not in the cluster
        const clusterEmails = new Set(allRelatedContacts.map(c => c.email).filter(Boolean));
        const clusterPhones = new Set(allRelatedContacts.map(c => c.phoneNumber).filter(Boolean));
        const isNewEmail = emailStr && !clusterEmails.has(emailStr);
        const isNewPhone = phoneStr && !clusterPhones.has(phoneStr);
        if (isNewEmail || isNewPhone) {
            const newSecondary = await prisma.contact.create({
                data: {
                    email: emailStr ?? null,
                    phoneNumber: phoneStr ?? null,
                    linkedId: oldestPrimary.id,
                    linkPrecedence: 'secondary'
                }
            });
            allRelatedContacts.push(newSecondary);
        }
        // Format Final Response Output
        const finalEmails = new Set();
        const finalPhones = new Set();
        const secondaryIds = [];
        // Ensure the primary contact's info is first in arrays (per requirements)
        if (oldestPrimary.email)
            finalEmails.add(oldestPrimary.email);
        if (oldestPrimary.phoneNumber)
            finalPhones.add(oldestPrimary.phoneNumber);
        for (const contact of allRelatedContacts) {
            if (contact.email)
                finalEmails.add(contact.email);
            if (contact.phoneNumber)
                finalPhones.add(contact.phoneNumber);
            if (contact.id !== oldestPrimary.id) {
                secondaryIds.push(contact.id);
            }
        }
        return res.status(200).json({
            contact: {
                primaryContactId: oldestPrimary.id,
                emails: Array.from(finalEmails),
                phoneNumbers: Array.from(finalPhones),
                secondaryContactIds: secondaryIds
            }
        });
    }
    catch (error) {
        console.error("Error in /identify:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
//# sourceMappingURL=index.js.map