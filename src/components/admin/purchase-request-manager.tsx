"use client";

import { useState } from 'react';
import { dataManager, type PurchaseRequest, type InventoryCategory } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from '../ui/badge';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

const categories: InventoryCategory[] = ["Kitchen", "Floor", "Facilities", "Factory"];

const statusVariant: Record<PurchaseRequest['status'], 'default' | 'secondary' | 'destructive'> = {
    pending: 'secondary',
    approved: 'default',
    rejected: 'destructive'
};

export default function PurchaseRequestManager() {
    const [requests, setRequests] = useState<PurchaseRequest[]>(dataManager.purchaseRequests);
    const [selectedRequest, setSelectedRequest] = useState<PurchaseRequest | null>(null);
    const { toast } = useToast();

    const refreshState = () => {
        setRequests([...dataManager.purchaseRequests]);
    };

    const handleStatusChange = (requestId: string, newStatus: 'approved' | 'rejected') => {
        const req = dataManager.purchaseRequests.find(r => r.id === requestId);
        if (!req) return;

        req.status = newStatus;

        if (newStatus === 'approved') {
            // In a real app, approved items would be added to inventory logs 'in'
            // after they are actually received. Here we'll simulate it.
             req.items.forEach(requestedItem => {
                const inventoryItem = dataManager.inventoryItems.find(inv => inv.name.toLowerCase() === requestedItem.itemName.toLowerCase());
                if (inventoryItem) {
                    inventoryItem.stock += requestedItem.quantity;
                } else {
                     // Add as a new item if it's custom and approved
                     dataManager.inventoryItems.push({
                         id: `item-${Date.now()}-${Math.random()}`,
                         name: requestedItem.itemName,
                         category: req.category,
                         stock: requestedItem.quantity,
                         unit: requestedItem.unit
                     });
                }
            });
             toast({ title: "Request Approved", description: "Stock levels have been updated." });
        } else {
            toast({ title: "Request Rejected", description: "The request has been marked as rejected." });
        }

        refreshState();
        setSelectedRequest(null);
    };

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>Pending & Past Requests</CardTitle>
                    <CardDescription>Review purchase requests from all departments.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="all" className="w-full">
                        <TabsList>
                            <TabsTrigger value="all">All</TabsTrigger>
                            <TabsTrigger value="pending">Pending</TabsTrigger>
                            <TabsTrigger value="approved">Approved</TabsTrigger>
                            <TabsTrigger value="rejected">Rejected</TabsTrigger>
                        </TabsList>
                        
                        {(['all', 'pending', 'approved', 'rejected'] as const).map(status => (
                            <TabsContent key={status} value={status}>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Requested By</TableHead>
                                            <TableHead>Category</TableHead>
                                            <TableHead>Items</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {requests.filter(r => status === 'all' || r.status === status).sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()).map(request => (
                                            <TableRow key={request.id}>
                                                <TableCell>{request.createdAt.toLocaleDateString()}</TableCell>
                                                <TableCell>{request.requestedBy}</TableCell>
                                                <TableCell>{request.category}</TableCell>
                                                <TableCell>{request.items.length}</TableCell>
                                                <TableCell>
                                                    <Badge variant={statusVariant[request.status]} className={cn(request.status === 'approved' && "bg-green-600")}>{request.status}</Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="outline" size="sm" onClick={() => setSelectedRequest(request)}>View Details</Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TabsContent>
                        ))}
                    </Tabs>
                </CardContent>
            </Card>

            <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
                <DialogContent>
                    {selectedRequest && (
                        <>
                            <DialogHeader>
                                <DialogTitle>Request from {selectedRequest.requestedBy}</DialogTitle>
                                <DialogDescription>
                                    Category: {selectedRequest.category} | Submitted on {selectedRequest.createdAt.toLocaleString()}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="py-4">
                                <h4 className="font-semibold mb-2">Requested Items</h4>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Item Name</TableHead>
                                            <TableHead>Quantity</TableHead>
                                            <TableHead>Unit</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {selectedRequest.items.map((item, index) => (
                                            <TableRow key={index}>
                                                <TableCell>{item.itemName} {item.isCustom && <Badge variant="outline">Custom</Badge>}</TableCell>
                                                <TableCell>{item.quantity}</TableCell>
                                                <TableCell>{item.unit}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                                {selectedRequest.notes && (
                                    <div className='mt-4'>
                                        <h4 className='font-semibold'>Notes</h4>
                                        <p className='text-sm text-muted-foreground p-2 bg-secondary rounded-md'>{selectedRequest.notes}</p>
                                    </div>
                                )}
                            </div>
                            <DialogFooter>
                                {selectedRequest.status === 'pending' ? (
                                    <>
                                        <Button variant="ghost" onClick={() => setSelectedRequest(null)}>Close</Button>
                                        <Button variant="destructive" onClick={() => handleStatusChange(selectedRequest.id, 'rejected')}>Reject</Button>
                                        <Button onClick={() => handleStatusChange(selectedRequest.id, 'approved')}>Approve</Button>
                                    </>
                                ) : (
                                    <Button onClick={() => setSelectedRequest(null)}>Close</Button>
                                )}
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
