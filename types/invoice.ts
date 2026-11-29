export interface InvoiceLine {
  description: string;
  amount: number;
}
export interface InvoiceParty {
  name: string;
  address: string;
}

export interface InvoiceSender extends InvoiceParty {
  taxNumber: string;
  email: string;
  phone: string;
  bankName: string;
  accountHolder: string;
  iban: string;
  bic: string;
}

export interface CreateInvoiceBody {
  clientId: string;
  issueDate: string;
  serviceDate: string;
  recipient: InvoiceParty;
  sender: InvoiceSender;
  items: InvoiceLine[];
  paymentTerms: string;
  note: string;
}
